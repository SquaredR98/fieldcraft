import { describe, it, expect } from "vitest";
import { createEngine, validateSchema, type FormEngineSchema } from "../src";

// The schema check is a check: what the developer wrote reaches the engine
// whole. It used to return a copy with every key it did not list removed, so
// readonly, validateOn, ariaLabel, ariaDescription, metadata, tags,
// createdAt, updatedAt and settings.serverUrl were silently ignored.

const schema = {
  id: "k",
  version: "1.0.0",
  title: "K",
  submitAction: { type: "callback" },
  metadata: { campaign: "spring" },
  tags: ["intake"],
  createdAt: "2026-12-01",
  updatedAt: "2026-12-12",
  settings: { serverUrl: "https://drafts.example.com" },
  sections: [
    {
      id: "s",
      title: "S",
      questions: [
        {
          id: "a",
          type: "short_text",
          label: "A",
          readonly: true,
          validateOn: "change",
          ariaLabel: "Your A",
          ariaDescription: "More about A",
          config: { type: "short_text", someFutureKey: 1 },
        },
      ],
    },
  ],
} as unknown as FormEngineSchema;

describe("the schema check keeps every key", () => {
  it("returns the schema as written", () => {
    expect(validateSchema(schema)).toEqual(schema);
  });

  it("so the engine honours readonly", () => {
    const engine = createEngine(schema, { telemetry: false });
    expect(engine.isFieldReadonly("a")).toBe(true);
    expect(engine.getSchema().metadata).toEqual({ campaign: "spring" });
    expect(engine.getSchema().settings?.serverUrl).toBe("https://drafts.example.com");
  });

  it("still rejects a broken schema", () => {
    expect(() => validateSchema({ ...schema, sections: [] })).toThrow();
  });
});
