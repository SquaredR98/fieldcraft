import { describe, it, expect } from "vitest";
import { allScenarios } from "@squaredr/fieldcraft-scenarios";
import type { FormEngineSchema } from "../src";
import { createFlowEngine } from "../src/engine/create-flow-engine";
import { compile } from "../src/flow";

// getNextCandidates() names the steps the current step can lead to, so the
// renderer can fetch their text while the respondent answers. A step is a
// question in conversational mode and a section otherwise.
//
// The promise: computed when a step is reached, before it is answered, the
// list contains wherever the respondent goes next. A condition that reads a
// field the respondent can still change on this step (or a calculated field
// built from one) may go either way, so both branches are candidates. A
// condition on anything else is decided by the current values.

type Q = Record<string, unknown>;
const opts = { telemetry: false };

function form(sections: Q[], displayMode = "conversational"): FormEngineSchema {
  return {
    id: "c",
    version: "1.0.0",
    title: "C",
    submitAction: { type: "callback" },
    settings: { displayMode },
    sections,
  } as unknown as FormEngineSchema;
}

const text = (id: string, extra: Q = {}): Q => ({ id, type: "short_text", label: id, ...extra });
const yesNo = (id: string): Q => ({
  id,
  type: "single_select",
  label: id,
  options: [
    { value: "yes", label: "Yes" },
    { value: "no", label: "No" },
  ],
});
const when = (field: string, value: unknown) => ({ field, operator: "eq", value });

function engineFor(schema: FormEngineSchema) {
  const { flow, content } = compile(schema);
  return createFlowEngine({ flow, content }, opts);
}

describe("conversational: a step is a question", () => {
  it("is the next question in the section", () => {
    const engine = engineFor(form([{ id: "s1", title: "S", questions: [text("a"), text("b")] }]));

    expect(engine.getNextCandidates()).toEqual(["b"]);
  });

  it("crosses into the next section at the end of one", () => {
    const engine = engineFor(
      form([
        { id: "s1", title: "S1", questions: [text("a")] },
        { id: "s2", title: "S2", questions: [text("b")] },
      ]),
    );

    expect(engine.getNextCandidates()).toEqual(["b"]);
  });

  it("passes over display fields, which are never a question step", () => {
    const info = { id: "note", type: "info_block", label: "", config: { type: "info_block" } };
    const engine = engineFor(
      form([{ id: "s1", title: "S", questions: [text("a"), info, text("b")] }]),
    );

    expect(engine.getNextCandidates()).toEqual(["b"]);
  });

  it("is empty on the last step", () => {
    const engine = engineFor(form([{ id: "s1", title: "S", questions: [text("a")] }]));

    expect(engine.getNextCandidates()).toEqual([]);
  });
});

describe("conversational: conditions on the current answer go either way", () => {
  it("names a question shown by this answer, and the one after it", () => {
    const engine = engineFor(
      form([
        {
          id: "s1",
          title: "S",
          questions: [yesNo("pet"), text("pet_name", { showIf: when("pet", "yes") }), text("end")],
        },
      ]),
    );

    expect(engine.getNextCandidates()).toEqual(["pet_name", "end"]);
  });

  it("names every jump this answer can take, plus the default", () => {
    const engine = engineFor(
      form([
        {
          id: "s1",
          title: "S1",
          questions: [yesNo("route")],
          onExit: { rules: [{ condition: when("route", "yes"), jumpTo: "s3" }], default: "s2" },
        },
        { id: "s2", title: "S2", questions: [text("two")] },
        { id: "s3", title: "S3", questions: [text("three")] },
      ]),
    );

    expect(engine.getNextCandidates()).toEqual(["three", "two"]);
  });

  it("treats a calculated field built from this answer as undecided too", () => {
    const calc = {
      id: "double",
      type: "calculated",
      label: "Double",
      config: { type: "calculated", expression: "{n} * 2" },
    };
    const big = { field: "double", operator: "gt", value: 10 };
    const engine = engineFor(
      form([
        {
          id: "s1",
          title: "S",
          questions: [
            { id: "n", type: "number", label: "N" },
            text("big", { showIf: big }),
            text("end"),
            calc,
          ],
        },
      ]),
    );

    expect(engine.getNextCandidates()).toEqual(["big", "end"]);
  });
});

describe("conversational: conditions on earlier answers are decided", () => {
  const schema = form([
    {
      id: "s1",
      title: "S1",
      questions: [
        yesNo("pet"),
        text("mid"),
        text("pet_name", { showIf: when("pet", "yes") }),
        text("end"),
      ],
    },
  ]);

  it("leaves out a question an earlier answer hides", () => {
    const engine = engineFor(schema);
    engine.setValue("pet", "no");
    engine.nextQuestion();

    expect(engine.getState().currentQuestionId).toBe("mid");
    expect(engine.getNextCandidates()).toEqual(["end"]);
  });

  it("keeps a question an earlier answer shows, and stops there", () => {
    const engine = engineFor(schema);
    engine.setValue("pet", "yes");
    engine.nextQuestion();

    expect(engine.getNextCandidates()).toEqual(["pet_name"]);
  });

  it("follows only the jump an earlier answer has decided", () => {
    const engine = engineFor(
      form([
        {
          id: "s1",
          title: "S1",
          questions: [yesNo("route"), text("last")],
          onExit: { rules: [{ condition: when("route", "yes"), jumpTo: "s3" }], default: "s2" },
        },
        { id: "s2", title: "S2", questions: [text("two")] },
        { id: "s3", title: "S3", questions: [text("three")] },
      ]),
    );
    engine.setValue("route", "yes");
    engine.nextQuestion();

    expect(engine.getNextCandidates()).toEqual(["three"]);
  });

  it("passes over a section an earlier answer hides", () => {
    const engine = engineFor(
      form([
        { id: "s1", title: "S1", questions: [yesNo("pet"), text("last")] },
        { id: "s2", title: "S2", showIf: when("pet", "yes"), questions: [text("pet_name")] },
        { id: "s3", title: "S3", questions: [text("end")] },
      ]),
    );
    engine.setValue("pet", "no");
    engine.nextQuestion();

    expect(engine.getNextCandidates()).toEqual(["end"]);
  });
});

describe("conversational: sections with nothing to ask", () => {
  it("looks through them, and stops if they loop", () => {
    const info = (id: string) => ({
      id,
      type: "info_block",
      label: "",
      config: { type: "info_block" },
    });
    const engine = engineFor(
      form([
        { id: "s1", title: "S1", questions: [text("a")], onExit: { rules: [], default: "s2" } },
        { id: "s2", title: "S2", questions: [info("i2")], onExit: { rules: [], default: "s3" } },
        { id: "s3", title: "S3", questions: [info("i3")], onExit: { rules: [], default: "s2" } },
      ]),
    );

    expect(engine.getNextCandidates()).toEqual([]);
  });
});

describe("stepped: a step is a section", () => {
  it("names the sections this section's answers can lead to", () => {
    const engine = engineFor(
      form(
        [
          {
            id: "s1",
            title: "S1",
            questions: [yesNo("route"), text("other")],
            onExit: { rules: [{ condition: when("route", "yes"), jumpTo: "s3" }] },
          },
          { id: "s2", title: "S2", questions: [text("two")] },
          { id: "s3", title: "S3", questions: [text("three")] },
        ],
        "stepped",
      ),
    );

    expect(engine.getNextCandidates()).toEqual(["s3", "s2"]);
  });

  it("is the next section when there is no logic", () => {
    const engine = engineFor(
      form(
        [
          { id: "s1", title: "S1", questions: [text("a")] },
          { id: "s2", title: "S2", questions: [text("b")] },
        ],
        "stepped",
      ),
    );

    expect(engine.getNextCandidates()).toEqual(["s2"]);
  });
});

describe("every scenario: where the respondent goes is among the candidates", () => {
  const position = (
    state: { currentQuestionId: string; currentSectionId: string },
    conv: boolean,
  ) => (conv ? state.currentQuestionId : state.currentSectionId);

  it.each(allScenarios.map((s) => [s.id, s] as const))("%s", (_id, scenario) => {
    const conv = scenario.schema.settings?.displayMode === "conversational";
    const initialValues = scenario.initialValues;
    const engine = createFlowEngine(compile(scenario.schema), { ...opts, initialValues });
    let here = position(engine.getState(), conv);
    let candidates = engine.getNextCandidates();

    for (const step of scenario.steps) {
      if (step.do === "setValue") {
        engine.setValue(step.field, step.value);
      } else if (step.do === "nextQuestion") {
        engine.nextQuestion();
      } else if (step.do === "nextSection") {
        engine.nextSection();
      } else if (step.do === "prevQuestion") {
        engine.prevQuestion();
      } else if (step.do === "prevSection") {
        engine.prevSection();
      } else if (step.do === "goToStep") {
        engine.goToStep(step.step);
      } else {
        engine.jumpTo(step.section);
      }
      const now = position(engine.getState(), conv);
      if (now === here) {
        continue;
      }
      const forward = step.do === "nextQuestion" || step.do === "nextSection";
      if (forward) {
        expect(candidates, `${here} → ${now}`).toContain(now);
      }
      here = now;
      candidates = engine.getNextCandidates();
    }
  });
});

describe("the structural type list", () => {
  it("matches the one navigation.ts uses, so both agree on what a question step is", async () => {
    const { readFileSync } = await import("node:fs");
    const { STRUCTURAL_TYPES } = await import("../src/engine/next-candidates");
    const source = readFileSync(new URL("../src/engine/navigation.ts", import.meta.url), "utf8");
    const block = /STRUCTURAL_TYPES = new Set\(\[([^\]]*)\]/.exec(source)?.[1] ?? "";
    const listed = [...block.matchAll(/"([^"]+)"/g)].map((m) => m[1]);

    expect(listed.length).toBeGreaterThan(0);
    expect(new Set(listed)).toEqual(STRUCTURAL_TYPES);
  });
});
