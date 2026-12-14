import { describe, it, expect } from "vitest";
import { compile, expand, validateSchema, type FormEngineSchema } from "../src";

// L6 review step (owner, 2026-12-13): a schema setting, since it changes the
// steps the respondent goes through. It is logic, so it lives in the flow map.

const schema = {
  id: "r",
  version: "1.0.0",
  title: "R",
  submitAction: { type: "callback" },
  settings: { displayMode: "stepped", review: true },
  sections: [{ id: "s", title: "S", questions: [{ id: "a", type: "short_text", label: "A" }] }],
} as unknown as FormEngineSchema;

describe("settings.review", () => {
  it("is accepted by the schema check", () => {
    expect(validateSchema(schema).settings?.review).toBe(true);
  });

  it("is rejected when not a boolean", () => {
    expect(() => validateSchema({ ...schema, settings: { review: "yes" } })).toThrow();
  });

  it("travels in the flow map, not the content", () => {
    const { flow, content } = compile(schema);
    expect(flow.st).toMatchObject({ review: true });
    expect(JSON.stringify(content)).not.toContain("review");
    expect(expand(flow, content).settings?.review).toBe(true);
  });
});
