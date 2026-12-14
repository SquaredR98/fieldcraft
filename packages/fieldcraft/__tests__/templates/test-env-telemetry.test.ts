import { describe, it, expect, vi, afterEach } from "vitest";
import { createEngine } from "../../src/index";
import { allTemplates } from "../../src/templates";

// The execution tests create an engine per template. Under Node telemetry is
// on by default, so without the opt-out in vitest.config.ts each run would post
// one event per template id.

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("test environment", () => {
  it("opts out of telemetry through the environment", () => {
    expect(process.env.FIELDCRAFT_TELEMETRY_ENABLED).toBe("false");
  });

  it("sends nothing when engines are created for every template", () => {
    const fetchSpy = vi.fn().mockResolvedValue(new Response(null));
    vi.stubGlobal("fetch", fetchSpy);

    for (const template of allTemplates) {
      createEngine(template.schema, {});
    }

    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
