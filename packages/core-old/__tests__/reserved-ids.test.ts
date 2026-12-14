import { describe, it, expect } from "vitest";
import { validateSchema, FormEngineSchemaError } from "../src/schema/schema-validator";

// Found 2026-12-14: answers are kept in objects keyed by question id, and
// "__proto__", "constructor" and "prototype" are not safe keys there.

const schema = (sectionId: string, questionId: string) => ({
  id: "s",
  version: "1.0.0",
  title: "S",
  submitAction: { type: "callback" },
  sections: [
    {
      id: sectionId,
      title: "A",
      questions: [{ id: questionId, type: "short_text", label: "Q" }],
    },
  ],
});

describe("reserved ids", () => {
  it.each(["__proto__", "constructor", "prototype"])("rejects %s as a question id", (id) => {
    expect(() => validateSchema(schema("a", id))).toThrow(FormEngineSchemaError);
    expect(() => validateSchema(schema("a", id))).toThrow(/reserved/);
  });

  it.each(["__proto__", "constructor", "prototype"])("rejects %s as a section id", (id) => {
    expect(() => validateSchema(schema(id, "q"))).toThrow(/reserved/);
  });

  it("accepts ordinary ids that merely contain those words", () => {
    expect(() => validateSchema(schema("constructor_info", "proto_type"))).not.toThrow();
  });
});
