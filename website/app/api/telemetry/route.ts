import { NextRequest, NextResponse } from "next/server";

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

/** Mirrors signPayload() in packages/core/src/engine/telemetry.ts. */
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

/** Field counts above this are not real forms; they are someone probing. */
const MAX_PLAUSIBLE_FIELDS = 2000;
const VALID_RUNTIMES = new Set(["node", "browser", "edge", "unknown"]);

type Telemetry = {
  schemaId: string;
  coreVersion: string;
  fieldCount?: number;
  sectionCount?: number;
  runtime?: string;
  nodeVersion?: string;
  schemaValid?: boolean;
  fieldTypes?: Record<string, number>;
  features?: Record<string, boolean>;
};

function isPlausible(b: Record<string, unknown>): b is Telemetry {
  if (typeof b.schemaId !== "string" || !b.schemaId) return false;
  if (typeof b.coreVersion !== "string" || !b.coreVersion) return false;
  // A version string is the one field this exists to answer, so it has to
  // look like one rather than be any string at all.
  if (!/^\d+\.\d+\.\d+/.test(b.coreVersion)) return false;

  if (b.fieldCount !== undefined) {
    if (typeof b.fieldCount !== "number" || !Number.isFinite(b.fieldCount)) return false;
    if (b.fieldCount < 0 || b.fieldCount > MAX_PLAUSIBLE_FIELDS) return false;
  }
  if (b.runtime !== undefined && !VALID_RUNTIMES.has(String(b.runtime))) return false;
  return true;
}

/** GA4 caps custom dimensions, so send buckets rather than raw counts. */
function sizeBucket(n: number | undefined): string {
  if (n === undefined) return "unknown";
  if (n <= 5) return "1-5";
  if (n <= 15) return "6-15";
  if (n <= 40) return "16-40";
  return "40+";
}

/*
 * GA4 Measurement Protocol, server-side only.
 *
 * The api_secret lives in the server environment and never ships to a
 * client — which is what makes it a real secret, unlike the signing key
 * above. This route is the only thing that talks to GA4.
 */
async function forwardToGa4(event: Telemetry): Promise<void> {
  const measurementId = process.env.GA4_MEASUREMENT_ID;
  const apiSecret = process.env.GA4_API_SECRET;
  if (!measurementId || !apiSecret) return;

  // GA4 requires a client_id. The hashed schema id is stable per schema and
  // carries nothing identifying, which is the right granularity here: we are
  // counting schemas in use, not people.
  const payload = {
    client_id: event.schemaId,
    non_personalized_ads: true,
    events: [
      {
        name: "engine_init",
        params: {
          core_version: event.coreVersion,
          runtime: event.runtime ?? "unknown",
          field_count_bucket: sizeBucket(event.fieldCount),
          section_count: event.sectionCount ?? 0,
          schema_valid: event.schemaValid === true ? "true" : "false",
          uses_conditions: event.features?.usesConditions ? "true" : "false",
          uses_computed: event.features?.usesComputed ? "true" : "false",
          uses_drafts: event.features?.usesDrafts ? "true" : "false",
          engagement_time_msec: "1",
        },
      },
    ],
  };

  await fetch(
    `https://www.google-analytics.com/mp/collect?measurement_id=${measurementId}&api_secret=${apiSecret}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    },
  );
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

  let body: Record<string, unknown>;
  try {
    body = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  if (!isPlausible(body)) {
    return NextResponse.json({ error: "invalid_payload" }, { status: 400 });
  }

  // Both destinations are fire-and-forget: a telemetry endpoint that makes
  // the caller wait on Google is worse than one that drops an event.
  void forwardToGa4(body).catch(() => {});

  const webhookUrl = process.env.TELEMETRY_WEBHOOK_URL;
  if (webhookUrl) {
    fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: raw,
    }).catch(() => {});
  }

  return NextResponse.json({ ok: true });
}
