import { describe, it, expect } from "vitest";
import * as z from "zod/mini";
import { validateSchema, FormEngineSchemaError } from "../src/schema/schema-validator";

// FormEngineSchemaError.issues is public API in our own shape, so swapping
// the validator behind it (zod 3 to 4) never changes what callers read.

function issuesOf(input: unknown) {
  try {
    validateSchema(input);
  } catch (error) {
    expect(error).toBeInstanceOf(FormEngineSchemaError);
    return (error as FormEngineSchemaError).issues;
  }
  throw new Error("expected validateSchema to throw");
}

const base = {
  id: "s",
  version: "1.0.0",
  title: "S",
  submitAction: { type: "callback" },
};

describe("FormEngineSchemaError.issues", () => {
  it("holds only path, message and code for a structural problem", () => {
    const issues = issuesOf({ ...base, sections: [] });
    expect(issues.length).toBeGreaterThan(0);
    for (const issue of issues) {
      expect(Object.keys(issue).sort()).toEqual(["code", "message", "path"]);
      expect(Array.isArray(issue.path)).toBe(true);
      expect(typeof issue.message).toBe("string");
      expect(typeof issue.code).toBe("string");
    }
  });

  it("points at the offending question", () => {
    const issues = issuesOf({
      ...base,
      sections: [{ id: "a", title: "A", questions: [{ id: "q", label: "Q" }] }],
    });
    expect(issues.some((i) => i.path.join(".").startsWith("sections.0.questions.0"))).toBe(true);
  });

  it("reports cross-reference problems as custom issues with an empty path", () => {
    const question = { id: "q", type: "short_text", label: "Q" };
    const issues = issuesOf({
      ...base,
      sections: [
        { id: "a", title: "A", questions: [question] },
        { id: "b", title: "B", questions: [question] },
      ],
    });
    expect(issues.length).toBeGreaterThan(0);
    for (const issue of issues) {
      expect(issue).toEqual({ code: "custom", path: [], message: expect.any(String) });
    }
  });

  it("explains each problem in words, not just \"Invalid input\"", () => {
    const issues = issuesOf({
      ...base,
      settings: { displayMode: "grid" },
      sections: [{ id: "a", title: "A", questions: [{ id: "q", type: 5, label: "Q" }] }],
    });
    expect(issues.length).toBeGreaterThan(0);
    for (const issue of issues) {
      expect(issue.message).not.toBe("Invalid input");
    }
    expect(issues.map((i) => i.message).join(" ")).toMatch(/string/);
  });

  it("leaves the host app's own zod messages alone", () => {
    issuesOf({ ...base, sections: [] });
    const result = z.string().safeParse(5);
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe("Invalid input");
  });
});
