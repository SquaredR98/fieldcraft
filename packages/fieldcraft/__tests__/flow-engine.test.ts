import { describe, it, expect } from "vitest";
import { allScenarios, type Step } from "@squaredr/fieldcraft-scenarios";
import * as pkg from "../src";
import type { FormEngineSchema } from "../src";
import { createEngine } from "../src/engine/create-engine";
import { createFlowEngine, FlowInputError } from "../src/engine/create-flow-engine";
import { compile } from "../src/flow";

// createFlowEngine runs the same engine from a flow map (plus whatever content
// has loaded). With full content it must be indistinguishable from
// createEngine(schema); without it, only text may differ.

type Engine = ReturnType<typeof createEngine>;

function apply(engine: Engine, step: Step): boolean | undefined {
  switch (step.do) {
    case "setValue":
      engine.setValue(step.field, step.value);
      return undefined;
    case "jumpTo":
      engine.jumpTo(step.section);
      return undefined;
    case "goToStep":
      return engine.goToStep(step.step);
    default:
      return engine[step.do]();
  }
}

function snapshot(engine: Engine, withText: boolean) {
  const s = engine.getState();
  const errors = withText
    ? s.errors
    : Object.keys(s.errors).filter((k) => (s.errors[k] ?? []).length > 0);
  return {
    currentSectionId: s.currentSectionId,
    currentQuestionId: s.currentQuestionId,
    footprint: s.footprint,
    footprintIndex: s.footprintIndex,
    visitedSectionIds: s.visitedSectionIds,
    values: s.values,
    canGoNextQuestion: s.canGoNextQuestion,
    canGoPrevQuestion: s.canGoPrevQuestion,
    canGoNext: s.canGoNext,
    canGoPrev: s.canGoPrev,
    errors,
  };
}

function trace(engine: Engine, steps: Step[], withText: boolean) {
  const out = [{ returned: undefined as boolean | undefined, state: snapshot(engine, withText) }];
  for (const step of steps) {
    out.push({ returned: apply(engine, step), state: snapshot(engine, withText) });
  }
  return out;
}

const json = <T>(v: T): T => JSON.parse(JSON.stringify(v));
const options = { telemetry: false };

describe("createFlowEngine behaves exactly like createEngine", () => {
  it.each(allScenarios.map((s) => [s.id, s] as const))("%s, with full content", (_id, sc) => {
    const { flow, content, runtime } = compile(sc.schema);
    const lean = createFlowEngine({ flow: json(flow), content: json(content), runtime }, options);

    expect(trace(lean, sc.steps, true)).toEqual(
      trace(createEngine(sc.schema, options), sc.steps, true),
    );
  });

  it.each(allScenarios.map((s) => [s.id, s] as const))("%s, with no content", (_id, sc) => {
    const lean = createFlowEngine({ flow: json(compile(sc.schema).flow) }, options);

    expect(trace(lean, sc.steps, false)).toEqual(
      trace(createEngine(sc.schema, options), sc.steps, false),
    );
  });
});

describe("text comes from whatever content is present", () => {
  const schema = allScenarios[0].schema;
  const { flow, content } = compile(schema);
  const first = schema.sections[0].questions[0];

  it("returns real labels when content is given", () => {
    const engine = createFlowEngine({ flow, content }, options);
    expect(engine.getQuestionById(first.id)?.label).toBe(first.label);
  });

  it("returns empty labels when it is not", () => {
    const engine = createFlowEngine({ flow }, options);
    expect(engine.getQuestionById(first.id)?.label).toBe("");
  });
});

describe("createFlowEngine rejects bad input", () => {
  const { flow, content } = compile(allScenarios[0].schema);

  it("a malformed flow map, listing what is wrong", () => {
    const bad = { ...json(flow), m: 9 };
    expect(() => createFlowEngine({ flow: bad as never }, options)).toThrow(FlowInputError);
    expect(() => createFlowEngine({ flow: bad as never }, options)).toThrow(/m: must be 0, 1 or 2/);
  });

  it("a hostile flow map", () => {
    const raw = JSON.stringify(flow).replace('"m":', '"g":{"__proto__":{"x":1}},"m":');
    expect(() => createFlowEngine({ flow: JSON.parse(raw) }, options)).toThrow(/forbidden key/);
  });

  it("content for another version of the form", () => {
    const stale = { ...json(content), sv: "0.0.1" };
    expect(() => createFlowEngine({ flow, content: stale }, options)).toThrow(
      /content is for version/,
    );
  });
});

describe("there is no validation bypass", () => {
  it("createEngine's module exports nothing but createEngine", async () => {
    const mod = await import("../src/engine/create-engine");
    expect(Object.keys(mod)).toEqual(["createEngine"]);
  });

  it("no option switches validation off", () => {
    const invalid = { id: "x", version: "1", sections: [] } as unknown as FormEngineSchema;
    const sneaky = { ...options, prevalidated: true, PREVALIDATED: true } as never;

    expect(() => createEngine(invalid, sneaky)).toThrow();
    expect(Object.keys(pkg)).not.toContain("buildEngine");
  });
});
