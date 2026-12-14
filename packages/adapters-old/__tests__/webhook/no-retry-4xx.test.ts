import { describe, it, expect, vi, beforeEach } from "vitest";
import { createWebhookAdapter } from "../../src/webhook/webhook-adapter";

// 1.x fix (2026-12-14): a refused request (most 4xx) fails the same way each
// time, so retrying it only delays the error and can deliver a duplicate.

const response = {
  schemaId: "s1",
  schemaVersion: "1",
  submittedAt: "2026-01-01T00:00:00Z",
  sessionToken: "t1",
  values: { name: "Ada" },
};
const status = (code: number) => ({ ok: code < 400, status: code, statusText: String(code) });

beforeEach(() => {
  vi.restoreAllMocks();
});

describe("webhook retries", () => {
  it("does not retry a 400", async () => {
    const fetch = vi.fn().mockResolvedValue(status(400));
    vi.stubGlobal("fetch", fetch);
    const adapter = createWebhookAdapter({ url: "https://x.test", secret: "s", retryDelayMs: 1 });
    await expect(adapter.submit(response as never)).rejects.toThrow(/400/);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it.each([429, 503])("still retries %i", async (code) => {
    const fetch = vi.fn().mockResolvedValueOnce(status(code)).mockResolvedValue(status(200));
    vi.stubGlobal("fetch", fetch);
    const adapter = createWebhookAdapter({ url: "https://x.test", secret: "s", retryDelayMs: 1 });
    await adapter.submit(response as never);
    expect(fetch).toHaveBeenCalledTimes(2);
  });
});
