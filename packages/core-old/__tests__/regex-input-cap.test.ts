import { describe, it, expect } from "vitest";
import { runBuiltInRule } from "../src/validators/built-in";
import { evaluate } from "../src/engine/condition-evaluator";

// 1.x fix (2026-12-14): an answer longer than 10,000 characters is not tested
// against a schema regex, which bounds the time a slow regex can take on it.

const long = "a".repeat(10_001);

describe("schema regexes and long answers", () => {
  it("a pattern rule fails an answer over 10,000 characters", () => {
    expect(runBuiltInRule({ type: "pattern", regex: "^a+$" }, long)).not.toBeNull();
    expect(runBuiltInRule({ type: "pattern", regex: "^a+$" }, "a".repeat(10_000))).toBeNull();
  });

  it("a matches condition is false for an answer over 10,000 characters", () => {
    expect(evaluate({ field: "q", operator: "matches", value: "^a+$" }, { q: long })).toBe(false);
  });
});
