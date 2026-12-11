import { describe, it, expect } from "vitest";
import { allTemplates } from "@squaredr/fieldcraft-templates";
import { allScenarios, type Step } from "@squaredr/fieldcraft-scenarios";
import type { FormEngineSchema } from "../src";
import { createEngine } from "../src/engine/create-engine";
import { compile, decode, expand } from "../src/flow";

// decode(flow) is the engine's view of a form: the logic, and no text at all.
// The proof that nothing the engine needs was lost: every scenario behaves
// identically on the decoded form and on the original.

/** The one piece of text the authoring validator insists on. 2.2 validates the flow map instead. */
const withTitle = (decoded: FormEngineSchema, original: FormEngineSchema) => ({
  ...decoded,
  title: original.title,
});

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

/** State the engine decides. Error text is content, so only which fields have errors. */
function snapshot(engine: Engine) {
  const s = engine.getState();
  return {
    currentSectionId: s.currentSectionId,
    currentQuestionId: s.currentQuestionId,
    footprint: s.footprint,
    footprintIndex: s.footprintIndex,
    visitedSectionIds: s.visitedSectionIds,
    visibleSectionIds: s.visibleSectionIds,
    values: s.values,
    canGoNext: s.canGoNext,
    canGoPrev: s.canGoPrev,
    canGoNextQuestion: s.canGoNextQuestion,
    canGoPrevQuestion: s.canGoPrevQuestion,
    fieldsWithErrors: Object.keys(s.errors).filter((k) => (s.errors[k] ?? []).length > 0),
  };
}

function run(schema: FormEngineSchema, steps: Step[]) {
  const engine = createEngine(schema, { telemetry: false });
  const trace = [{ returned: undefined as boolean | undefined, state: snapshot(engine) }];
  for (const step of steps) {
    trace.push({ returned: apply(engine, step), state: snapshot(engine) });
  }
  return trace;
}

describe("decode keeps everything the engine needs", () => {
  it.each(allScenarios.map((s) => [s.id, s] as const))("scenario %s", (_id, scenario) => {
    const decoded = withTitle(decode(compile(scenario.schema).flow), scenario.schema);

    expect(run(decoded, scenario.steps)).toEqual(run(scenario.schema, scenario.steps));
  });

  it.each(allTemplates.map((t) => [t.schema.id, t.schema] as const))("template %s", (_id, s) => {
    const decoded = withTitle(decode(compile(s).flow), s);
    const validationOf = (schema: FormEngineSchema) => {
      const engine = createEngine(schema, { telemetry: false });
      return Object.keys(engine.validate().errors).sort();
    };

    expect(run(decoded, [])).toEqual(run(s, []));
    expect(validationOf(decoded)).toEqual(validationOf(s));
  });
});

describe("decode carries no text", () => {
  const marked = {
    id: "marked",
    version: "1.0.0",
    title: "TEXT_title",
    submitAction: { type: "callback" },
    sections: [
      {
        id: "s",
        title: "TEXT_section",
        description: "TEXT_description",
        questions: [
          {
            id: "q",
            type: "single_select",
            label: "TEXT_label",
            helpText: "TEXT_help",
            placeholder: "TEXT_placeholder",
            validation: [{ type: "required", message: "TEXT_message" }],
            options: [{ value: "a", label: "TEXT_option" }],
          },
        ],
      },
    ],
  } as unknown as FormEngineSchema;

  it("has no readable text anywhere", () => {
    expect(JSON.stringify(decode(compile(marked).flow))).not.toMatch(/TEXT_/);
  });

  it("keeps ids, types, rules and option values", () => {
    const q = decode(compile(marked).flow).sections[0].questions[0];

    expect(q).toMatchObject({ id: "q", type: "single_select", label: "" });
    expect(q.validation).toEqual([{ type: "required" }]);
    expect(q.options?.map((o) => o.value)).toEqual(["a"]);
  });

  it("works from a flow map that came over the network as JSON", () => {
    const json = JSON.parse(JSON.stringify(compile(marked).flow));
    expect(decode(json).sections[0].questions[0].id).toBe("q");
  });
});

describe("expand with partial content", () => {
  it("fills text for the steps it has, and leaves the rest empty", () => {
    const schema = allScenarios[0].schema;
    const { flow, content } = compile(schema);
    const firstId = schema.sections[0].questions[0].id;
    const partial = { ...content, items: { [firstId]: content.items[firstId] } };

    const questions = expand(flow, partial).sections[0].questions;

    expect(questions[0].label).toBe(schema.sections[0].questions[0].label);
    expect(questions[1].label).toBe("");
  });
});
