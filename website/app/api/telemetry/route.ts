import { after, NextRequest, NextResponse } from "next/server";
import { isPlausibleTelemetry } from "@/lib/telemetry-ga4";
import { forwardTelemetry } from "@/lib/telemetry-forward";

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

// Simple in-memory rate limiter: IP → { count, resetAt }
const rateLimits = new Map<string, { count: number; resetAt: number }>();
const MAX_REQUESTS_PER_MINUTE = 100;

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = rateLimits.get(ip);

  if (!entry || now > entry.resetAt) {
    rateLimits.set(ip, { count: 1, resetAt: now + 60_000 });
    return false;
  }

  entry.count++;
  return entry.count > MAX_REQUESTS_PER_MINUTE;
}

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

export async function POST(request: NextRequest) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (isRateLimited(ip)) {
    return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  }

  // Read as text, not json: the signature covers the exact bytes sent, and
  // re-serialising a parsed object would not reproduce them.
  const raw = await request.text();

  const ts = Number(request.headers.get("x-fc-timestamp"));
  const sig = request.headers.get("x-fc-signature");

  if (!Number.isFinite(ts) || Math.abs(Date.now() - ts) > MAX_SKEW_MS) {
    return NextResponse.json({ error: "stale" }, { status: 401 });
  }
  if (!sig || sig !== signPayload(raw, ts)) {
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
  const event = body;
  after(() => forwardTelemetry(event, raw));

  return NextResponse.json({ ok: true });
}
