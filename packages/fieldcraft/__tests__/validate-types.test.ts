import { describe, it, expect } from "vitest";
import { allTemplates } from "@squaredr/fieldcraft-templates";
import { allScenarios } from "@squaredr/fieldcraft-scenarios";
import type { FormEngineSchema } from "../src";
import { compile, validateFlow } from "../src/flow";
import { makeSyntheticForm } from "../bench/synthetic";

// The lean path skips zod, so validateFlow must check what the engine relies
// on: conditions name real questions, jumps name real sections, and rule
// arguments, option values and config values have the types the engine reads.
// Everything compile() produces must still pass.

type Json = Record<string, unknown>;

const schema = {
  id: "t",
  version: "1.0.0",
  title: "T",
  submitAction: { type: "callback" },
  sections: [
    {
      id: "s1",
      title: "S1",
      questions: [
        {
          id: "n",
          type: "number",
          label: "N",
          validation: [
            { type: "min", value: 1 },
            { type: "pattern", regex: "^\\d+$" },
          ],
          config: { type: "number", min: 0, max: 9 },
        },
        {
          id: "pick",
          type: "single_select",
          label: "Pick",
          showIf: { field: "n", operator: "gt", value: 1 },
          options: [{ value: "a", label: "A" }],
          config: { type: "single_select", allowOther: true },
        },
        {
          id: "ad",
          type: "address",
          label: "Ad",
          config: { type: "address", fields: ["street", "zip"] },
        },
        {
          id: "rp",
          type: "repeater",
          label: "Rp",
          config: {
            type: "repeater",
            minEntries: 1,
            fields: [{ id: "rp_q", type: "short_text", label: "Q" }],
          },
        },
      ],
      onExit: { rules: [{ condition: { field: "n", operator: "eq", value: 5 }, jumpTo: "s2" }] },
    },
    { id: "s2", title: "S2", questions: [{ id: "c", type: "short_text", label: "C" }] },
  ],
} as unknown as FormEngineSchema;

const fresh = () => JSON.parse(JSON.stringify(compile(schema).flow)) as Json;
const q = (f: Json) => f.q as Json[];
const errorsOf = (flow: unknown) => {
  const r = validateFlow(flow);
  return r.ok ? "" : r.errors.join("\n");
};
const withChange = (change: (f: Json) => void) => {
  const flow = fresh();
  change(flow);
  return errorsOf(flow);
};

describe("everything compile() produces still passes", () => {
  const all = [
    ...allTemplates.map((t) => t.schema),
    ...allScenarios.map((s) => s.schema),
    makeSyntheticForm(1000),
    schema,
  ];

  it.each(all.map((s) => [s.id, s] as const))("%s", (_id, s) => {
    expect(errorsOf(JSON.parse(JSON.stringify(compile(s).flow)))).toBe("");
  });
});

describe("references must point at the right kind of thing", () => {
  it("rejects a condition on an id that is not a question", () => {
    // compile() refuses this schema, so build the flow map without the check:
    // exactly what a hand-edited or tampered flow map would look like.
    const ghost = structuredClone(schema) as unknown as { sections: Json[] };
    ((ghost.sections[0].questions as Json[])[1].showIf as Json).field = "ghost";
    const flow = JSON.parse(
      JSON.stringify(compile(ghost as unknown as FormEngineSchema, { validate: false }).flow),
    );

    expect(errorsOf(flow)).toMatch(/q\[1\]\.c: condition references unknown field/);
  });

  it("rejects a condition on a section id", () => {
    expect(withChange((f) => ((q(f)[1].c as unknown[])[0] = 0))).toMatch(/unknown field/);
  });

  it("rejects a jump to a question instead of a section", () => {
    const err = withChange((f) => {
      const exit = (f.s as Json[])[0].x as { r: unknown[][] };
      exit.r[0][1] = 1;
    });
    expect(err).toMatch(/s\[0\]\.x\.r\[0\]: jump target is not a section/);
  });

  it("accepts a condition on a field nested in a repeater", () => {
    const flow = fresh();
    const nested = (q(flow)[3].g as { fields: Json[] }).fields[0].i as number;
    q(flow)[1].c = [nested, "?"];
    expect(errorsOf(flow)).toBe("");
  });
});

describe("rule arguments have the right types", () => {
  it.each<[string, unknown, RegExp]>([
    ["a non-numeric min", ["mn", "abc"], /q\[0\]\.v\[0\]: argument 1 must be a number/],
    ["a missing min value", ["mn"], /q\[0\]\.v\[0\]: argument 1 is required/],
    ["a non-string pattern", ["pt", 5], /argument 1 must be a string/],
    ["a non-array file type list", ["ft", "image/png"], /argument 1 must be a list of strings/],
    ["too many arguments", ["rq", true], /takes at most 0 arguments/],
    ["a bad object-form argument", { r: "mx", a: ["x"] }, /argument 1 must be a number/],
  ])("rejects %s", (_label, rule, message) => {
    expect(withChange((f) => (q(f)[0].v = [rule]))).toMatch(message);
  });

  it("accepts a missing middle argument, which travels as null", () => {
    expect(withChange((f) => (q(f)[0].v = [["dt", null, "2030-01-01"]]))).toBe("");
  });

  it("does not type-check custom (x:) rules, which it cannot know", () => {
    expect(withChange((f) => (q(f)[0].v = [["x:company_rule", { any: "thing" }]]))).toBe("");
  });
});

describe("option values and config values have the types the engine reads", () => {
  it.each<[string, (f: Json) => void, RegExp]>([
    ["an object as an option value", (f) => (q(f)[1].o = [{}]), /q\[1\]\.o\[0\]: option value/],
    ["a string min", (f) => ((q(f)[0].g as Json).min = "abc"), /q\[0\]\.g\.min: must be a number/],
    [
      "a non-boolean allowOther",
      (f) => ((q(f)[1].g as Json).allowOther = "yes"),
      /q\[1\]\.g\.allowOther: must be true or false/,
    ],
    [
      "a numeric expression",
      (f) => (q(f)[0].g = { type: "number", expression: 5 }),
      /q\[0\]\.g\.expression: must be a string/,
    ],
    [
      "address fields that are not strings",
      (f) => ((q(f)[2].g as Json).fields = [1]),
      /q\[2\]\.g\.fields: must be a list of strings/,
    ],
  ])("rejects %s", (_label, change, message) => {
    expect(withChange(change)).toMatch(message);
  });
});
