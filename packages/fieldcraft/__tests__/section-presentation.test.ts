import { describe, it, expect } from "vitest";
import { compile, expand, validateContent, validateSchema, type FormEngineSchema } from "../src";

// L2: a section can say how it presents itself (full / compact / hidden).
// Presentation is content: it travels in the content pack and the engine
// never reads it.

function schema(presentation?: unknown): FormEngineSchema {
  return {
    id: "sp",
    version: "1.0.0",
    title: "SP",
    submitAction: { type: "callback" },
    sections: [
      {
        id: "s",
        title: "Contact",
        description: "How to reach you",
        ...(presentation !== undefined && { presentation }),
        questions: [{ id: "q", type: "short_text", label: "Q" }],
      },
    ],
  } as unknown as FormEngineSchema;
}

describe("section.presentation", () => {
  it.each(["full", "compact", "hidden"])("accepts %s", (p) => {
    expect(() => validateSchema(schema(p))).not.toThrow();
  });

  it("rejects anything else", () => {
    expect(() => validateSchema(schema("tiny"))).toThrow();
  });

  it("compiles as content and expands back unchanged, with nothing unclassified", () => {
    const original = schema("compact");
    const compiled = compile(original);

    expect(compiled.report?.unclassified ?? []).not.toContain("sections.s.presentation");
    expect(JSON.stringify(compiled.flow)).not.toContain("compact");
    expect(expand(compiled.flow, compiled.content).sections[0].presentation).toBe("compact");
  });

  it("an untrusted content pack with a bad value is refused", () => {
    const { flow, content } = compile(schema("compact"));
    const bad = { ...content, sections: { s: { ...content.sections.s, p: "tiny" } } };

    expect(validateContent(bad, flow).ok).toBe(false);
    expect(validateContent(content, flow).ok).toBe(true);
  });
});
