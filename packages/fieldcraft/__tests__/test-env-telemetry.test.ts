import { describe, it, expect, vi, afterEach } from "vitest";
import { createEngine } from "../src/engine/create-engine";
import type { FormEngineSchema } from "../src/types/schema";

// This suite creates hundreds of engines under Node, where telemetry is on by
// default. Without the opt-out in vitest.config.ts every run posts real
// events and our own CI shows up in the adoption numbers.

const schema: FormEngineSchema = {
  id: "test-env-telemetry-guard",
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
