import { after, NextRequest, NextResponse } from "next/server";
import { isPlausibleTelemetry } from "@/lib/telemetry-ga4";
import { forwardTelemetry } from "@/lib/telemetry-forward";
import { createRateLimiter } from "@/lib/rate-limit";
import { createSeenOnce } from "@/lib/seen-once";

/*
 * Telemetry intake.
 *
 * Signature verification here is a noise filter, not an authentication
 * boundary. The signing key ships inside a public npm package, so a
 * determined forger reads it in thirty seconds. What it stops is everything
 * that is not trying: scanners, curl probes, bots, misrouted traffic. Treat
 * every field below as untrusted input regardless of a valid signature —
 * the plausibility checks are what actually keep the data usable.
 */

const SIGNING_KEY = "fc_pk_2026_tel_v1";

/** A captured request is useless after this. */
const MAX_SKEW_MS = 5 * 60 * 1000;

/** A real event is about half a kilobyte. */
const MAX_BODY_BYTES = 8 * 1024;

/** Vercel bills by duration: the GA4 call has a 5 s timeout, so 10 s is ample. */
export const maxDuration = 10;

// Inside its window a captured request is still valid: forward each once.
const seenOnce = createSeenOnce({ windowMs: 2 * MAX_SKEW_MS, max: 10_000 });

// 100 requests a minute per IP, in memory only. An IP is kept for its
// one-minute window and no longer (privacy policy, section 3.6).
const rateLimit = createRateLimiter({ max: 100, windowMs: 60_000 });

/** Mirrors signPayload() in packages/fieldcraft/src/engine/telemetry.ts (1.x core signs the same way). */
function signPayload(body: string, timestamp: number): string {
  const input = `${SIGNING_KEY}.${timestamp}.${body}`;
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < input.length; i++) {
    const c = input.charCodeAt(i);
    h1 = ((h1 ^ c) * 0x01000193) | 0;
    h2 = ((h2 + c) * 0x85ebca6b) | 0;
  }
  return Math.abs(h1).toString(36) + "." + Math.abs(h2).toString(36);
}

/** The body as text, or null past `max` bytes, without reading further. */
async function readCapped(request: NextRequest, max: number): Promise<string | null> {
  if (Number(request.headers.get("content-length") ?? 0) > max) return null;
  const reader = request.body?.getReader();
  if (!reader) return "";
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > max) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  return new TextDecoder().decode(Buffer.concat(chunks));
}

export async function POST(request: NextRequest) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (rateLimit.limited(ip)) {
    return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  }

  // Headers first: nothing is read for a request that fails them.
  const ts = Number(request.headers.get("x-fc-timestamp"));
  const sig = request.headers.get("x-fc-signature");
  if (!Number.isFinite(ts) || Math.abs(Date.now() - ts) > MAX_SKEW_MS) {
    return NextResponse.json({ error: "stale" }, { status: 401 });
  }
  if (!sig) {
    return NextResponse.json({ error: "bad_signature" }, { status: 401 });
  }

  // Read as text, not json: the signature covers the exact bytes sent, and
  // re-serialising a parsed object would not reproduce them.
  const raw = await readCapped(request, MAX_BODY_BYTES);
  if (raw === null) {
    return NextResponse.json({ error: "too_large" }, { status: 413 });
  }
  if (sig !== signPayload(raw, ts)) {
    return NextResponse.json({ error: "bad_signature" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  if (!isPlausibleTelemetry(body)) {
    return NextResponse.json({ error: "invalid_payload" }, { status: 400 });
  }

  // Answer first; forward once the response is sent. after() keeps a
  // serverless function alive for it, where an unawaited fetch was dropped.
  // The GA4 api_secret stays in the server environment and never reaches a
  // client, which makes it a real secret, unlike the signing key above.
  // A replay answers the same, but is not forwarded again.
  if (seenOnce.first(`${ts}.${sig}`)) {
    const event = body;
    after(() => forwardTelemetry(event));
  }

  return NextResponse.json({ ok: true });
}
