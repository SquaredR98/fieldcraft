import { describe, it, expect } from "vitest";
import { allTemplates } from "@squaredr/fieldcraft-templates";
import { allScenarios } from "@squaredr/fieldcraft-scenarios";
import type { FormEngineSchema } from "../src";
import { createEngine } from "../src/engine/create-engine";
import { FormEngineSchemaError } from "../src/schema/schema-validator";
import { compile } from "../src/flow";
import { makeSyntheticForm } from "../bench/synthetic";

// compile() runs the full authoring check (the same one createEngine runs) by
// default, so nothing becomes a flow map without passing today's rules. It
// must accept exactly what createEngine accepts — no new strictness.

const base = {
  id: "v",
  version: "1.0.0",
  title: "V",
  submitAction: { type: "callback" },
} as const;

const invalid: [string, FormEngineSchema][] = [
  ["no sections", { ...base, sections: [] } as unknown as FormEngineSchema],
  [
    "a jump to a section that does not exist",
    {
      ...base,
      sections: [
        {
          id: "s",
          title: "S",
          questions: [{ id: "q", type: "short_text", label: "Q" }],
          onExit: { rules: [], default: "nowhere" },
        },
      ],
    } as unknown as FormEngineSchema,
  ],
  [
    "a condition on a field that does not exist",
    {
      ...base,
      sections: [
        {
          id: "s",
          title: "S",
          questions: [
            {
              id: "q",
              type: "short_text",
              label: "Q",
              showIf: { field: "ghost", operator: "eq", value: 1 },
            },
          ],
        },
      ],
    } as unknown as FormEngineSchema,
  ],
];

const caught = (fn: () => unknown): Error | undefined => {
  try {
    fn();
    return undefined;
  } catch (e) {
    return e as Error;
  }
};

describe("compile accepts what createEngine accepts", () => {
  const valid = [
    ...allTemplates.map((t) => t.schema),
    ...allScenarios.map((s) => s.schema),
    makeSyntheticForm(200),
  ];

  it.each(valid.map((s) => [s.id, s] as const))("%s", (_id, schema) => {
    expect(() => createEngine(schema, { telemetry: false })).not.toThrow();
    expect(() => compile(schema)).not.toThrow();
  });

  it("including custom field types, as today", () => {
    const custom = {
      ...base,
      sections: [{ id: "s", title: "S", questions: [{ id: "q", type: "my_widget", label: "Q" }] }],
    } as unknown as FormEngineSchema;

    expect(() => compile(custom)).not.toThrow();
  });
});

describe("compile rejects what createEngine rejects, the same way", () => {
  it.each(invalid)("%s", (_label, schema) => {
    const fromEngine = caught(() => createEngine(schema, { telemetry: false }));
    const fromCompile = caught(() => compile(schema));

    expect(fromCompile).toBeInstanceOf(FormEngineSchemaError);
    expect(fromCompile?.message).toBe(fromEngine?.message);
  });
});

describe("the escape hatch", () => {
  it("compile(schema, { validate: false }) skips the check, for tools that already ran it", () => {
    const [, ghost] = invalid[2];
    expect(() => compile(ghost, { validate: false })).not.toThrow();
  });
});
