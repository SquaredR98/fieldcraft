import { describe, it, expect, vi, afterEach } from "vitest";
import { createEngine, type FormEngineSchema } from "@squaredr/fieldcraft-core";

// jsdom still exposes `process.versions.node`, so core detects Node here and
// telemetry defaults to on. The opt-out lives in vitest.config.ts.

const schema: FormEngineSchema = {
  id: "react-test-env-telemetry-guard",
  version: "1.0.0",
  title: "Guard",
  submitAction: { type: "callback" },
  sections: [{ id: "s", title: "S", questions: [{ id: "q", type: "short_text", label: "Q" }] }],
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("test environment", () => {
  it("opts out of telemetry through the environment", () => {
    expect(process.env.FIELDCRAFT_TELEMETRY_ENABLED).toBe("false");
  });

  it("sends nothing when an engine is created with default options", () => {
    const fetchSpy = vi.fn().mockResolvedValue(new Response(null));
    vi.stubGlobal("fetch", fetchSpy);

    createEngine(schema, {});

    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
