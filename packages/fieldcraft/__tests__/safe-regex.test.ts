import { describe, it, expect } from "vitest";
import { hasNestedRepeat, MAX_REGEX_INPUT } from "../src/utils/safe-regex";
import { validateSchema } from "../src/schema/schema-validator";
import { runBuiltInRule } from "../src/validators/built-in";
import { evaluate } from "../src/engine/condition-evaluator";

// Found 2026-12-14: schema regexes ran as written. A repeated group that can
// end in an open-ended repeat, such as (a+)+, takes exponential time on some
// short answers, so one respondent could stall a server validating them.

describe("hasNestedRepeat", () => {
  it.each(["(a+)+$", "(a*)*", "(\\w+\\s?)+$", "((ab)+)+", "(?:x|y+)+", "(a+){2,}", "^(\\d+)*$"])(
    "flags %s",
    (source) => {
      expect(hasNestedRepeat(source)).toBe(true);
    },
  );

  it.each([
    "^([a-z]+\\.)+[a-z]+$",
    "^(\\d{3}-)+\\d{4}$",
    "^\\d+$",
    "(ab)+",
    "^[(a+)+]$",
    "\\(a+\\)+",
    "^(a+){2}$",
    "^[A-Z]{2}\\d{2}[A-Z0-9]{1,30}$",
  ])("allows %s", (source) => {
    expect(hasNestedRepeat(source)).toBe(false);
  });
});

const form = (question: Record<string, unknown>) => ({
  id: "s",
  version: "1.0.0",
  title: "S",
  submitAction: { type: "callback" },
  sections: [
    {
      id: "a",
      title: "A",
      questions: [
        { id: "q", type: "short_text", label: "Q" },
        { id: "r", label: "R", ...question },
      ],
    },
  ],
});

describe("validateSchema", () => {
  it("refuses a pattern rule with a nested repeat", () => {
    const schema = form({
      type: "short_text",
      validation: [{ type: "pattern", regex: "^(a+)+$" }],
    });
    expect(() => validateSchema(schema)).toThrow(/nested repeat/);
  });

  it("refuses a matches condition with a nested repeat", () => {
    const schema = form({
      type: "short_text",
      showIf: { field: "q", operator: "matches", value: "(\\w+\\s?)+$" },
    });
    expect(() => validateSchema(schema)).toThrow(/nested repeat/);
  });

  it("accepts the common safe patterns", () => {
    const schema = form({
      type: "short_text",
      validation: [{ type: "pattern", regex: "^([a-z]+\\.)+[a-z]+$" }],
    });
    expect(() => validateSchema(schema)).not.toThrow();
  });
});

describe("at run time", () => {
  const pattern = (regex: string, value: string) =>
    runBuiltInRule({ type: "pattern", regex, message: "Invalid format" }, value);

  it("a pattern with a nested repeat is not run: the answer fails it", () => {
    expect(pattern("^(a+)+$", "aaa")).toBe("Invalid format");
  });

  it("a matches condition with a nested repeat is not run: it is false", () => {
    expect(evaluate({ field: "q", operator: "matches", value: "^(a+)+$" }, { q: "aaa" })).toBe(
      false,
    );
  });

  it(`an answer longer than ${MAX_REGEX_INPUT} characters is not tested`, () => {
    const long = "a".repeat(MAX_REGEX_INPUT + 1);
    expect(pattern("^a+$", long)).toBe("Invalid format");
    expect(pattern("^a+$", "a".repeat(MAX_REGEX_INPUT))).toBeNull();
    expect(evaluate({ field: "q", operator: "matches", value: "^a+$" }, { q: long })).toBe(false);
  });
});
