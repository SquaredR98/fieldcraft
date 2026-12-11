import { describe, it, expect } from "vitest";
import { createEngine } from "@squaredr/fieldcraft";
import type { FormEngineSchema } from "@squaredr/fieldcraft-core";
import type { Step } from "@squaredr/fieldcraft-scenarios";
import { describeAction, describeCondition, pathModel, whereNow } from "./story";

// The Lab explains each scenario in words: what the step does, where the
// respondent is now, and the form's map with the path drawn on it.

const routed = (displayMode: string) =>
  ({
    id: `story-${displayMode}`,
    version: "1.0.0",
    title: "Story",
    submitAction: { type: "callback" },
    settings: { displayMode },
    sections: [
      {
        id: "plan",
        title: "Plan",
        questions: [{ id: "tier", type: "short_text", label: "Which tier?" }],
        onExit: {
          rules: [
            { condition: { field: "tier", operator: "eq", value: "enterprise" }, jumpTo: "ent" },
          ],
        },
      },
      {
        id: "gen",
        title: "General",
        questions: [{ id: "g1", type: "short_text", label: "General question" }],
        onExit: { rules: [], default: "end" },
      },
      {
        id: "ent",
        title: "Enterprise",
        questions: [{ id: "e1", type: "short_text", label: "Company" }],
      },
      {
        id: "end",
        title: "Wrap up",
        showIf: { field: "tier", operator: "neq", value: "skip" },
        questions: [{ id: "done", type: "short_text", label: "Anything else?" }],
      },
    ],
  }) as unknown as FormEngineSchema;

const engineFor = (mode: string) => createEngine(routed(mode), { telemetry: false });
const model = (engine: ReturnType<typeof engineFor>) =>
  pathModel(engine.getSchema(), engine.getState(), (id) => engine.isFieldVisible(id));

describe("actions in words", () => {
  const schema = routed("stepped");
  it.each<[Step, string]>([
    [
      { do: "setValue", field: "tier", value: "enterprise" },
      'Answer “Which tier?” with "enterprise"',
    ],
    [{ do: "nextSection" }, "Press Next"],
    [{ do: "nextQuestion" }, "Press Next"],
    [{ do: "prevSection" }, "Press Back"],
    [{ do: "prevQuestion" }, "Press Back"],
    [{ do: "jumpTo", section: "end" }, "Jump straight to “Wrap up”"],
    [{ do: "goToStep", step: "e1" }, "Open a link to “Company”"],
    [{ do: "goToStep", step: "ent" }, "Open a link to “Enterprise”"],
  ])("%j", (step, words) => {
    expect(describeAction(step, schema)).toBe(words);
  });
});

describe("conditions in words", () => {
  it("reads a leaf and a group", () => {
    expect(describeCondition({ field: "tier", operator: "eq", value: "enterprise" })).toBe(
      'tier = "enterprise"',
    );
    expect(
      describeCondition({
        combine: "OR",
        conditions: [
          { field: "a", operator: "gt", value: 3 },
          { field: "b", operator: "isNotEmpty" },
        ],
      }),
    ).toBe("a > 3 or b is answered");
  });
});

describe("where the respondent is", () => {
  it("names the section in stepped mode, the question in conversational mode", () => {
    expect(whereNow(routed("stepped"), engineFor("stepped").getState())).toBe("“Plan”");
    expect(whereNow(routed("conversational"), engineFor("conversational").getState())).toBe(
      "“Which tier?” in Plan",
    );
  });
});

describe("the path map", () => {
  it("numbers the path in stepped mode and marks where it went", () => {
    const engine = engineFor("stepped");
    engine.setValue("tier", "enterprise");
    engine.nextSection();
    const m = model(engine);

    expect(m.trail.map((t) => [t.label, t.status])).toEqual([
      ["Plan", "behind"],
      ["Enterprise", "current"],
    ]);
    const byId = Object.fromEntries(m.sections.map((s) => [s.id, s]));
    expect(byId.plan).toMatchObject({ status: "visited", steps: [1] });
    expect(byId.ent).toMatchObject({ status: "current", steps: [2] });
    expect(byId.gen).toMatchObject({ status: "not-taken", steps: [] });
  });

  it("states each exit in words, and which one the path took", () => {
    const engine = engineFor("stepped");
    engine.setValue("tier", "enterprise");
    engine.nextSection();
    const plan = model(engine).sections[0];

    expect(plan.exits).toEqual([
      { when: 'if tier = "enterprise"', target: "Enterprise", taken: true },
      { when: "otherwise", target: "General", taken: false },
    ]);
    expect(model(engine).sections[1].exits).toEqual([
      { when: "then", target: "Wrap up", taken: false },
    ]);
  });

  it("shows the path ahead after Back", () => {
    const engine = engineFor("stepped");
    engine.setValue("tier", "enterprise");
    engine.nextSection();
    engine.prevSection();

    expect(model(engine).trail.map((t) => t.status)).toEqual(["current", "ahead"]);
    expect(model(engine).sections[2].status).toBe("ahead");
  });

  it("marks a section visited earlier but no longer on the path as abandoned", () => {
    const engine = engineFor("stepped");
    engine.setValue("tier", "basic");
    engine.nextSection();
    engine.prevSection();
    engine.setValue("tier", "enterprise");

    expect(model(engine).sections[1]).toMatchObject({ id: "gen", status: "abandoned" });
  });

  it("marks a section an answer hid", () => {
    const engine = engineFor("stepped");
    engine.setValue("tier", "skip");

    expect(model(engine).sections[3].status).toBe("hidden");
  });

  it("numbers questions in conversational mode", () => {
    const engine = engineFor("conversational");
    engine.setValue("tier", "enterprise");
    engine.nextQuestion();
    const m = model(engine);

    expect(m.trail.map((t) => t.label)).toEqual(["Which tier?", "Company"]);
    expect(m.sections[0].questions[0]).toMatchObject({ id: "tier", status: "visited", steps: [1] });
    expect(m.sections[2].questions[0]).toMatchObject({ id: "e1", status: "current", steps: [2] });
    expect(m.sections[1].questions[0]).toMatchObject({ status: "not-taken", steps: [] });
  });

  it("has no path in classic mode, which shows every section at once", () => {
    const m = model(engineFor("classic"));

    expect(m.mode).toBe("classic");
    expect(m.trail).toEqual([]);
  });
});
