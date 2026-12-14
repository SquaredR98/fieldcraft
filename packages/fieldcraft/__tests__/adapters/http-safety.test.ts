import { describe, it, expect, vi, beforeEach } from "vitest";
import { createHttpAdapter, createHttpSchemaAdapter, type FormResponse } from "../../src";
import { createWebhookAdapter } from "../../src/adapters/webhook/webhook-adapter";

// Found 2026-12-14: requests followed redirects, carrying their headers (an
// API key, a token) to wherever the redirect pointed, and schema ids went
// into URLs unencoded, so an id could change which endpoint was called.

const response: FormResponse = {
  responseId: "r1",
  schemaId: "s1",
  schemaVersion: "1",
  submittedAt: "2026-01-01T00:00:00Z",
  sessionToken: "t1",
  values: {},
};
const ok = () => ({
  ok: true,
  status: 200,
  statusText: "OK",
  type: "basic",
  json: async () => ({}),
});
const redirected = () => ({ ok: false, status: 302, statusText: "Found", type: "basic" });
// What a browser returns for redirect: "manual".
const opaque = () => ({ ok: false, status: 0, statusText: "", type: "opaqueredirect" });

beforeEach(() => {
  vi.restoreAllMocks();
});

const senders = {
  http: () => createHttpAdapter({ url: "https://x.test/submit", headers: { "X-Api-Key": "k" } }),
  webhook: () =>
    createWebhookAdapter({
      url: "https://x.test/hook",
      secret: "s",
      headers: { "X-Api-Key": "k" },
    }),
};

describe.each(Object.entries(senders))("the %s adapter", (_, make) => {
  it("does not follow redirects", async () => {
    const fetch = vi.fn().mockResolvedValue(ok());
    vi.stubGlobal("fetch", fetch);
    await make().submit(response);
    expect((fetch.mock.calls[0]?.[1] as RequestInit).redirect).toBe("manual");
  });

  it.each([
    ["a 3xx", redirected],
    ["an opaque redirect", opaque],
  ])("fails at once on %s, saying it was redirected", async (_, answer) => {
    const fetch = vi.fn().mockResolvedValue(answer());
    vi.stubGlobal("fetch", fetch);
    await expect(make().submit(response)).rejects.toThrow(/redirect/i);
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});

describe("the HTTP schema adapter", () => {
  const schemas = () => createHttpSchemaAdapter({ baseUrl: "https://x.test", cacheTtl: 0 });

  it("does not follow redirects", async () => {
    const fetch = vi.fn().mockResolvedValue(ok());
    vi.stubGlobal("fetch", fetch);
    await schemas().load("contact");
    await schemas().healthCheck?.();
    for (const [, init] of fetch.mock.calls) {
      expect((init as RequestInit).redirect).toBe("manual");
    }
  });

  it("encodes schema ids in the URL", async () => {
    const fetch = vi.fn().mockResolvedValue(ok());
    vi.stubGlobal("fetch", fetch);
    const adapter = schemas();
    await adapter.load("a/../b?x=1");
    await adapter.delete("a/../b?x=1");
    await adapter.save({ id: "a/../b?x=1" } as never);
    for (const [url] of fetch.mock.calls) {
      expect(url).toBe("https://x.test/schemas/a%2F..%2Fb%3Fx%3D1");
    }
  });
});
