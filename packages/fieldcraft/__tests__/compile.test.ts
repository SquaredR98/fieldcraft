import { describe, it, expect } from "vitest";
import { allTemplates } from "@squaredr/fieldcraft-templates";
import { allScenarios } from "@squaredr/fieldcraft-scenarios";
import type { FormEngineSchema } from "../src";
import { compile, expand } from "../src/flow";

// These tests cover the ENCODING, including edge cases an author cannot
// produce (a condition on a missing field). Validation itself is covered in
// compile-validation.test.ts, so it is skipped here on purpose.
const compileUnchecked = (s: FormEngineSchema) => compile(s, { validate: false });

const roundTrip = (s: FormEngineSchema) => {
  const { flow, content, runtime } = compileUnchecked(s);
  return expand(flow, content, runtime);
};

/** Every encoding path at least once. TEXT_ markers must never reach the flow map. */
const kitchenSink = {
  id: "kitchen-sink",
  version: "3.1.0",
  title: "TEXT_title",
  description: "TEXT_description",
  submitAction: { type: "callback" },
  settings: { displayMode: "conversational", allowDraftSave: false },
  metadata: { owner: "TEXT_metadata" },
  sections: [
    {
      id: "s1",
      title: "TEXT_section_title",
      description: "TEXT_section_description",
      questions: [
        {
          id: "age",
          type: "number",
          label: "TEXT_label",
          labelFormat: "markdown",
          helpText: "TEXT_help",
          helpTextFormat: "plain",
          placeholder: "TEXT_placeholder",
          required: true,
          disabled: false,
          validateOn: "blur",
          prefillKey: "age_param",
          ariaLabel: "TEXT_aria",
          validation: [
            { type: "min", value: 18, message: "TEXT_message_min" },
            {
              type: "max",
              value: 120,
              message: "TEXT_message_max",
              severity: "warning",
              applyIf: { field: "plan", operator: "eq", value: "pro" },
            },
            { type: "pattern", regex: "^\\d+$", flags: "u" },
          ],
          config: { type: "number", min: 0, max: 130, prefix: "TEXT_prefix" },
          customProps: { tracking: "TEXT_custom" },
        },
        {
          id: "plan",
          type: "single_select",
          label: "TEXT_label_plan",
          required: { field: "age", operator: "gte", value: 18 },
          showIf: {
            combine: "OR",
            conditions: [
              { field: "age", operator: "gt", value: 10 },
              { conditions: [{ field: "ghost", operator: "exists" }] },
            ],
          },
          options: [
            { value: "free", label: "TEXT_option_free", helpText: "TEXT_option_help" },
            { value: 2, label: "TEXT_option_two", exclusive: true },
            { value: false, label: "TEXT_option_false", exclusive: false },
          ],
        },
        { id: "sig", type: "my_custom_signature", label: "TEXT_custom_type" },
        { id: "st", type: "st", label: "TEXT_custom_named_like_a_code" },
      ],
      onExit: {
        rules: [{ condition: { field: "plan", operator: "eq", value: "free" }, jumpTo: "s3" }],
        default: "s2",
      },
    },
    {
      id: "s2",
      title: "TEXT_s2",
      showIf: { field: "age", operator: "lt", value: 99 },
      questions: [
        {
          id: "note",
          type: "info_block",
          label: "TEXT_info",
          config: { type: "info_block", content: "TEXT_info_content" },
        },
      ],
    },
    {
      id: "s3",
      title: "TEXT_s3",
      questions: [{ id: "done", type: "short_text", label: "TEXT_done" }],
    },
  ],
} as unknown as FormEngineSchema;

describe("compile → expand round trip", () => {
  it.each(allTemplates.map((t) => [t.schema.id, t.schema] as const))(
    "template %s",
    (_id, schema) => {
      expect(roundTrip(schema)).toEqual(schema);
    },
  );

  it.each(allScenarios.map((s) => [s.id, s.schema] as const))("scenario %s", (_id, schema) => {
    expect(roundTrip(schema)).toEqual(schema);
  });

  it("the kitchen-sink fixture, including every edge case", () => {
    expect(roundTrip(kitchenSink)).toEqual(kitchenSink);
  });
});

describe("the flow map", () => {
  const { flow, content } = compileUnchecked(kitchenSink);
  const json = JSON.stringify(flow);

  it("carries no human-readable text", () => {
    expect(json).not.toMatch(/TEXT_/);
  });

  it("lists every id once, in schema order, and refers to them by index", () => {
    expect(flow.k.slice(0, 9)).toEqual([
      "s1",
      "age",
      "plan",
      "sig",
      "st",
      "s2",
      "note",
      "s3",
      "done",
    ]);
    expect(new Set(flow.k).size).toBe(flow.k.length);
    expect(flow.s[0].i).toBe(0);
    // A value-less leaf has two elements: [i, op, undefined] would become null in JSON.
    expect(flow.q[1].c).toEqual([
      "|",
      [
        [1, ">", 10],
        ["*", [[flow.k.indexOf("ghost"), "?"]]],
      ],
    ]);
  });

  it("keeps a condition on an id the schema does not contain", () => {
    expect(flow.k).toContain("ghost");
  });

  it("uses short codes for built-in types and a prefixed name for custom ones", () => {
    expect(flow.q.map((q) => q.t)).toEqual([
      "nu",
      "ss",
      "x:my_custom_signature",
      "x:st",
      "ib",
      "st",
    ]);
  });

  it("encodes rules by code, with applyIf and severity in the object form", () => {
    expect(flow.q[0].v).toEqual([
      ["mn", 18],
      { r: "mx", a: [120], if: [2, "=", "pro"], sv: 1 },
      ["pt", "^\\d+$", "u"],
    ]);
  });

  it("puts option values in the flow map and their labels in content", () => {
    expect(flow.q[1].o).toEqual(["free", 2, false]);
    expect(flow.q[1].ox).toEqual({ 1: 1, 2: 0 });
    expect(content.items.plan).toMatchObject({
      o: [
        { l: "TEXT_option_free", h: "TEXT_option_help" },
        { l: "TEXT_option_two" },
        { l: "TEXT_option_false" },
      ],
    });
  });

  it("puts validation messages in content, keyed by rule index", () => {
    expect(content.items.age).toMatchObject({
      m: { 0: "TEXT_message_min", 1: "TEXT_message_max" },
    });
  });

  it("is plain JSON", () => {
    expect(JSON.parse(json)).toEqual(flow);
  });

  it("is deterministic", () => {
    expect(JSON.stringify(compileUnchecked(kitchenSink).flow)).toBe(json);
    expect(JSON.stringify(compileUnchecked(kitchenSink).content)).toBe(JSON.stringify(content));
  });
});

describe("compile", () => {
  it("does not mutate its input", () => {
    const frozen = structuredClone(kitchenSink);
    const deepFreeze = (o: unknown): void => {
      if (o && typeof o === "object") {
        Object.freeze(o);
        Object.values(o).forEach(deepFreeze);
      }
    };
    deepFreeze(frozen);

    expect(() => compileUnchecked(frozen)).not.toThrow();
    expect(frozen).toEqual(kitchenSink);
  });

  it("reports question and section keys it does not recognise, and keeps them", () => {
    const odd = structuredClone(kitchenSink) as unknown as {
      sections: { questions: Record<string, unknown>[] }[];
    };
    odd.sections[0].questions[0].futureKey = "kept";

    const { report } = compileUnchecked(odd as unknown as FormEngineSchema);

    expect(report.unclassified).toEqual(["questions.age.futureKey"]);
    expect(roundTrip(odd as unknown as FormEngineSchema)).toEqual(odd);
  });

  it("classifies every key the 1.x templates use", () => {
    for (const t of allTemplates) {
      expect(compileUnchecked(t.schema).report.unclassified).toEqual([]);
    }
  });
});
