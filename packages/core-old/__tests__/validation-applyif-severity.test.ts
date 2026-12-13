import { describe, expect, it, vi } from "vitest";
import { createEngine } from "../src/engine/create-engine";
import type { FormEngineSchema } from "../src/types/schema";
import type { ValidationRule } from "../src/types/validation";

const form = (rules: ValidationRule[]) =>
  ({
    id: "rules",
    version: "1.0.0",
    title: "Rules",
    submitAction: { type: "callback" },
    settings: { displayMode: "classic" },
    sections: [
      {
        id: "s",
        title: "S",
        questions: [
          {
            id: "country",
            type: "single_select",
            label: "Country",
            options: [
              { value: "uk", label: "UK" },
              { value: "us", label: "US" },
            ],
          },
          { id: "f", type: "short_text", label: "F", validation: rules },
        ],
      },
    ],
  }) as unknown as FormEngineSchema;

const make = (rules: ValidationRule[], onSubmit = vi.fn()) =>
  createEngine(form(rules), { telemetry: false, onSubmit });

describe("applyIf", () => {
  const rule: ValidationRule = {
    type: "minLength",
    value: 5,
    message: "UK postcodes are at least 5 characters",
    applyIf: { field: "country", operator: "eq", value: "uk" },
  };

  it("skips the rule while its condition is false", () => {
    const engine = make([rule]);
    engine.setValue("country", "us");
    engine.setValue("f", "abc");
    expect(engine.validate().errors.f).toBeUndefined();
  });

  it("applies the rule once its condition is true", () => {
    const engine = make([rule]);
    engine.setValue("country", "uk");
    engine.setValue("f", "abc");
    expect(engine.validate().errors.f).toEqual(["UK postcodes are at least 5 characters"]);
  });
});

describe("severity", () => {
  const warn: ValidationRule = { type: "maxLength", value: 3, message: "That is long", severity: "warning" };
  const info: ValidationRule = { type: "minLength", value: 5, message: "Longer is clearer", severity: "info" };

  it("a warning does not block: the form is valid and submits", async () => {
    const onSubmit = vi.fn();
    const engine = make([warn], onSubmit);
    engine.setValue("f", "abcdef");
    expect(engine.validate().valid).toBe(true);
    await engine.submit();
    expect(onSubmit).toHaveBeenCalledOnce();
  });

  it("a warning is reported as a notice, not an error", () => {
    const engine = make([warn]);
    engine.setValue("f", "abcdef");
    engine.validate();
    const state = engine.getState();
    expect(state.errors.f ?? []).toEqual([]);
    expect(state.notices.f).toEqual([{ message: "That is long", severity: "warning" }]);
  });

  it("info is reported as a notice too", () => {
    const engine = make([info]);
    engine.setValue("f", "ab");
    engine.validate();
    expect(engine.getState().notices.f).toEqual([{ message: "Longer is clearer", severity: "info" }]);
  });

  it("a notice clears once the answer satisfies the rule", () => {
    const engine = make([warn]);
    engine.setValue("f", "abcdef");
    engine.validate();
    engine.setValue("f", "ab");
    expect(engine.getState().notices.f ?? []).toEqual([]);
  });

  it("a rule with no severity still blocks, as before", () => {
    const engine = make([{ type: "maxLength", value: 3, message: "Too long" }]);
    engine.setValue("f", "abcdef");
    expect(engine.validate().valid).toBe(false);
    expect(engine.getState().notices.f ?? []).toEqual([]);
  });

  it("applyIf also governs a warning", () => {
    const engine = make([{ ...warn, applyIf: { field: "country", operator: "eq", value: "uk" } }]);
    engine.setValue("country", "us");
    engine.setValue("f", "abcdef");
    engine.validate();
    expect(engine.getState().notices.f ?? []).toEqual([]);
  });
});
