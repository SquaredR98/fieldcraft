import { createHmac } from "node:crypto";
import { describe, it, expect, vi, beforeEach } from "vitest";
import * as webhook from "../../../src/adapters/webhook/index";
import type { FormResponse } from "../../../src/index";

// Found 2026-12-14: the signature covered the body only, so a captured
// request could be sent again at any time, and receivers had no helper to
// check it. Now the timestamp is signed and verifyWebhook rejects stale ones.

const { createWebhookAdapter, verifyWebhook } = webhook;
const SECRET = "whsec_test";

const response: FormResponse = {
  responseId: "9b2f6c1e-0d6a-4f3b-8a51-2c7e5d1f4a90",
  schemaId: "contact",
  schemaVersion: "1.0.0",
  submittedAt: "2026-01-01T00:00:00Z",
  sessionToken: "t1",
  values: { name: "Ada" },
};

/** Sends one submission through the adapter and returns the request it made. */
async function captured() {
  const fetch = vi.fn().mockResolvedValue({ ok: true, status: 200, statusText: "OK" });
  vi.stubGlobal("fetch", fetch);
  await createWebhookAdapter({ url: "https://x.test/hook", secret: SECRET }).submit(response);
  const init = fetch.mock.calls[0]?.[1] as RequestInit;
  return { body: init.body as string, headers: init.headers as Record<string, string> };
}

beforeEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("the webhook signature", () => {
  it("covers the timestamp it sends as well as the body", async () => {
    const { body, headers } = await captured();
    const timestamp = headers["X-FieldCraft-Timestamp"];
    const expected = createHmac("sha256", SECRET).update(`${timestamp}.${body}`).digest("hex");
    expect(headers["X-FieldCraft-Signature"]).toBe(`sha256=${expected}`);
  });

  it("refuses an empty secret (an unset variable) when created", () => {
    expect(() => createWebhookAdapter({ url: "https://x.test", secret: "" })).toThrow(/secret/);
  });
});

describe("verifyWebhook", () => {
  it("accepts a request the adapter sent, and gives its idempotency key", async () => {
    const { body, headers } = await captured();
    expect(verifyWebhook({ body, headers, secret: SECRET })).toEqual({
      valid: true,
      idempotencyKey: response.responseId,
    });
  });

  it("reads headers in any case, and from a Headers object", async () => {
    const { body, headers } = await captured();
    const lower = Object.fromEntries(Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v]));
    expect(verifyWebhook({ body, headers: lower, secret: SECRET }).valid).toBe(true);
    expect(verifyWebhook({ body, headers: new Headers(headers), secret: SECRET }).valid).toBe(true);
  });

  it("rejects an altered body", async () => {
    const { body, headers } = await captured();
    const altered = body.replace("Ada", "Eve");
    expect(verifyWebhook({ body: altered, headers, secret: SECRET })).toEqual({
      valid: false,
      reason: "bad-signature",
    });
  });

  it("rejects a replay with a fresh timestamp but the old signature", async () => {
    const { body, headers } = await captured();
    const replay = {
      ...headers,
      "X-FieldCraft-Timestamp": new Date(Date.now() + 1000).toISOString(),
    };
    expect(verifyWebhook({ body, headers: replay, secret: SECRET }).valid).toBe(false);
  });

  it("rejects a request older than the tolerance (5 minutes by default)", async () => {
    const { body, headers } = await captured();
    const later = Date.now() + 6 * 60 * 1000;
    expect(verifyWebhook({ body, headers, secret: SECRET, now: later })).toEqual({
      valid: false,
      reason: "stale",
    });
    expect(
      verifyWebhook({ body, headers, secret: SECRET, now: later, toleranceSeconds: 600 }).valid,
    ).toBe(true);
  });

  it("rejects a wrong secret and missing headers", async () => {
    const { body, headers } = await captured();
    expect(verifyWebhook({ body, headers, secret: "other" }).valid).toBe(false);
    expect(verifyWebhook({ body, headers: {}, secret: SECRET })).toEqual({
      valid: false,
      reason: "missing-signature",
    });
  });
});

describe("the /adapters/webhook exports", () => {
  it("do not include the retry internals", () => {
    expect(Object.keys(webhook).sort()).toEqual(
      ["createWebhookAdapter", "signPayload", "verifyWebhook"].sort(),
    );
  });
});
