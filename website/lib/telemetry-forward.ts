import { toGa4Payload, type IncomingTelemetry } from "@/lib/telemetry-ga4";

/** A slow destination must not hold the function open. */
const TIMEOUT_MS = 5000;

export type ForwardEnv = {
  /** A GA4 property used for telemetry only, never the website's own. */
  GA4_MEASUREMENT_ID?: string;
  /** Its Measurement Protocol API secret: a server-side secret. */
  GA4_API_SECRET?: string;
  /** "1": send to GA4's validation endpoint and log what it says, to check the setup. */
  GA4_DEBUG?: string;
};

async function toGa4(
  event: IncomingTelemetry,
  env: ForwardEnv,
  fetchImpl: typeof fetch,
): Promise<void> {
  const id = env.GA4_MEASUREMENT_ID;
  const secret = env.GA4_API_SECRET;
  if (!id || !secret) return;

  const debug = env.GA4_DEBUG === "1";
  const query = new URLSearchParams({ measurement_id: id, api_secret: secret });
  const res = await fetchImpl(
    `https://www.google-analytics.com/${debug ? "debug/mp/collect" : "mp/collect"}?${query}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(toGa4Payload(event)),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    },
  );
  if (!res.ok) {
    console.warn(`[telemetry] GA4 answered ${res.status}`);
    return;
  }
  if (debug) {
    const body = (await res.json()) as { validationMessages?: unknown[] };
    console.info("[telemetry] GA4 validation:", body.validationMessages ?? []);
  }
}

/**
 * Sends one accepted event to GA4, if configured, and nowhere else (the
 * privacy policy, section 3.6, says so). Never throws. The route runs it in
 * after(), once it has answered.
 */
export async function forwardTelemetry(
  event: IncomingTelemetry,
  env: ForwardEnv = process.env as ForwardEnv,
  fetchImpl: typeof fetch = fetch,
): Promise<void> {
  try {
    await toGa4(event, env, fetchImpl);
  } catch (error) {
    // The reason only: the request URL carries the API secret.
    const reason = error instanceof Error ? error.name : "error";
    console.warn(`[telemetry] forwarding failed: ${reason}`);
  }
}
