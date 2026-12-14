import { describe, it, expect, vi, beforeEach } from "vitest";
import { forwardTelemetry } from "../../lib/telemetry-forward";
import { toGa4Payload, type IncomingTelemetry } from "../../lib/telemetry-ga4";

// The endpoint's forwarding to GA4 (and the optional webhook), on its own.

const event: IncomingTelemetry = {
  schemaId: "fc_abc123",
  coreVersion: "2.0.0",
  runtime: "node",
  fieldCount: 4,
};
const raw = JSON.stringify(event);
const env = { GA4_MEASUREMENT_ID: "G-TEST", GA4_API_SECRET: "s3cr&t" };
const ok = (body: unknown = {}) => ({ ok: true, status: 204, json: async () => body });

beforeEach(() => {
  vi.restoreAllMocks();
});

describe("forwardTelemetry", () => {
  it("sends the GA4 payload to the Measurement Protocol, with a timeout", async () => {
    const fetch = vi.fn().mockResolvedValue(ok());
    await forwardTelemetry(event, raw, env, fetch);
    const [url, init] = fetch.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(
      "https://www.google-analytics.com/mp/collect?measurement_id=G-TEST&api_secret=s3cr%26t",
    );
    expect(JSON.parse(init.body as string)).toEqual(toGa4Payload(event));
    expect(init.signal).toBeInstanceOf(AbortSignal);
  });

  it("with GA4_DEBUG, uses the validation endpoint and logs what GA4 says", async () => {
    const info = vi.spyOn(console, "info").mockImplementation(() => {});
    const messages = { validationMessages: [{ description: "bad param" }] };
    const fetch = vi.fn().mockResolvedValue(ok(messages));
    await forwardTelemetry(event, raw, { ...env, GA4_DEBUG: "1" }, fetch);
    expect(fetch.mock.calls[0]?.[0]).toContain("https://www.google-analytics.com/debug/mp/collect?");
    expect(info).toHaveBeenCalledWith("[telemetry] GA4 validation:", messages.validationMessages);
  });

  it("sends nothing to GA4 when it is not configured", async () => {
    const fetch = vi.fn().mockResolvedValue(ok());
    await forwardTelemetry(event, raw, {}, fetch);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("never throws, and logs a failure without the secret", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const fetch = vi.fn().mockRejectedValue(new Error("timed out"));
    await expect(forwardTelemetry(event, raw, env, fetch)).resolves.toBeUndefined();
    expect(warn).toHaveBeenCalled();
    expect(JSON.stringify(warn.mock.calls)).not.toContain("s3cr");
  });

  it("logs a GA4 answer that is not a success", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const fetch = vi.fn().mockResolvedValue({ ok: false, status: 400, json: async () => ({}) });
    await forwardTelemetry(event, raw, env, fetch);
    expect(warn).toHaveBeenCalledWith("[telemetry] GA4 answered 400");
  });

  it("passes the raw event to TELEMETRY_WEBHOOK_URL when set", async () => {
    const fetch = vi.fn().mockResolvedValue(ok());
    await forwardTelemetry(event, raw, { TELEMETRY_WEBHOOK_URL: "https://hook.test" }, fetch);
    const [url, init] = fetch.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://hook.test");
    expect(init.body).toBe(raw);
    expect(init.signal).toBeInstanceOf(AbortSignal);
  });
});
