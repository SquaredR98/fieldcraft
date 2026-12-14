import { describe, expect, it } from "vitest";
import { createEngine } from "../src/engine/create-engine";
import type { FormEngineSchema } from "../src/types/schema";
import type { ValidationRule } from "../src/types/validation";

// CORE-12: every rule the ValidationRule type offers must pass the schema check
// at createEngine and then run. Seven were typed and implemented but rejected
// at boot, so a schema TypeScript accepted could never load.

const form = (questions: Record<string, unknown>[]) =>
  ({
    id: "rules",
    version: "1.0.0",
    title: "Rules",
    submitAction: { type: "callback" },
    settings: { displayMode: "classic" },
    sections: [{ id: "s", title: "S", questions }],
  }) as unknown as FormEngineSchema;

const field = (type: string, rule: ValidationRule) => ({ id: "f", type, label: "F", validation: [rule] });

function errorsFor(type: string, rule: ValidationRule, value: unknown, extra: Record<string, unknown>[] = [], others: Record<string, unknown> = {}) {
  const engine = createEngine(form([field(type, rule), ...extra]), { telemetry: false });
  for (const [id, v] of Object.entries(others)) engine.setValue(id, v);
  engine.setValue("f", value);
  return engine.validate().errors.f ?? [];
}

const cases: [string, string, ValidationRule, unknown, unknown][] = [
  ["integer", "number", { type: "integer" }, 2.5, 3],
  ["positiveNumber", "number", { type: "positiveNumber" }, -1, 4],
  ["alphanumeric", "short_text", { type: "alphanumeric" }, "ab-1", "ab1"],
  ["noSpecialChars", "short_text", { type: "noSpecialChars" }, "hi!", "hi there"],
  ["minItems", "multi_select", { type: "minItems", value: 2 }, ["a"], ["a", "b"]],
  ["maxItems", "multi_select", { type: "maxItems", value: 1 }, ["a", "b"], ["a"]],
];

const options = { options: [{ value: "a", label: "A" }, { value: "b", label: "B" }] };

describe("rules the type offers are accepted by createEngine", () => {
  it.each(cases)("%s: loads, rejects a bad value, accepts a good one", (_, type, rule, bad, good) => {
    const extra = type === "multi_select" ? options : {};
    const make = (value: unknown) => {
      const engine = createEngine(form([{ ...field(type, rule), ...extra }]), { telemetry: false });
      engine.setValue("f", value);
      return engine.validate().errors.f ?? [];
    };
    expect(make(bad).length).toBeGreaterThan(0);
    expect(make(good)).toEqual([]);
  });

  it("compareToField: loads, and compares against the named field", () => {
    const rule: ValidationRule = { type: "compareToField", fieldId: "password", operator: "eq", message: "Must match" };
    const password = { id: "password", type: "short_text", label: "Password" };
    expect(errorsFor("short_text", rule, "abc", [password], { password: "xyz" })).toEqual(["Must match"]);
    expect(errorsFor("short_text", rule, "xyz", [password], { password: "xyz" })).toEqual([]);
  });

  it("compareToField naming a field that does not exist is rejected at load, like showIf", () => {
    const rule: ValidationRule = { type: "compareToField", fieldId: "nope", operator: "eq" };
    expect(() => createEngine(form([field("short_text", rule)]), { telemetry: false })).toThrow(/nope/);
  });

  it("a rule type nobody offers is still rejected at load", () => {
    const rule = { type: "bogus" } as unknown as ValidationRule;
    expect(() => createEngine(form([field("short_text", rule)]), { telemetry: false })).toThrow();
  });
});
