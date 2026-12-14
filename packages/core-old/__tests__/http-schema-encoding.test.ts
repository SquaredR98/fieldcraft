import { describe, it, expect, vi } from "vitest";
import { createHttpSchemaAdapter } from "../src/adapters/http-schema-adapter";

// 1.x fix (2026-12-14): a schema id went into the URL unencoded, so an id
// like "a/../b" could change which endpoint was called.

describe("the HTTP schema adapter", () => {
  it("encodes schema ids in the URL", async () => {
    const fetch = vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({}) });
    vi.stubGlobal("fetch", fetch);
    const adapter = createHttpSchemaAdapter({ baseUrl: "https://x.test", cacheTtl: 0 });
    await adapter.load("a/../b?x=1");
    await adapter.delete("a/../b?x=1");
    await adapter.save({ id: "a/../b?x=1" } as never);
    for (const [url] of fetch.mock.calls) {
      expect(url).toBe("https://x.test/schemas/a%2F..%2Fb%3Fx%3D1");
    }
  });
});
