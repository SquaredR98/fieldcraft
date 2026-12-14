import { describe, it, expect } from "vitest";
import { createEngine } from "../src/engine/create-engine";
import type { FormEngineSchema, Section } from "../src/types/schema";

// The deep-link guard. A URL can carry the current step; goToStep(id) moves
// there only if the respondent has legitimately reached it: it is on their
// path, it is still shown, and going forward never skips a step that is no
// longer valid. Anything else is refused, and nothing changes.

type Mode = "conversational" | "stepped" | "classic";
const when = (field: string, value: unknown) => ({ field, operator: "eq" as const, value });
const text = (id: string, extra: object = {}) => ({
  id,
  type: "short_text" as const,
  label: id,
  ...extra,
});

function form(displayMode: Mode, sections?: Section[]): FormEngineSchema {
  return {
    id: `goto-${displayMode}`,
    version: "1.0.0",
    title: "Go to",
    submitAction: { type: "callback" },
    settings: { displayMode },
    sections: sections ?? [
      {
        id: "plan",
        title: "Plan",
        questions: [text("name", { required: true }), text("tier")],
        onExit: { rules: [{ condition: when("tier", "enterprise"), jumpTo: "ent" }] },
      },
      {
        id: "gen",
        title: "General",
        questions: [text("g1")],
        onExit: { rules: [], default: "end" },
      },
      { id: "ent", title: "Enterprise", questions: [text("e1")] },
      { id: "end", title: "End", questions: [text("done")] },
    ],
  };
}

const engineFor = (mode: Mode, sections?: Section[]) =>
  createEngine(form(mode, sections), { telemetry: false });

/** Conversational: name → tier → e1 → done, then Back twice to tier. */
function walkedConversational() {
  const engine = engineFor("conversational");
  engine.setValue("name", "Ada");
  engine.nextQuestion();
  engine.setValue("tier", "enterprise");
  engine.nextQuestion();
  engine.nextQuestion();
  engine.prevQuestion();
  engine.prevQuestion();
  return engine;
}

const where = (engine: ReturnType<typeof engineFor>) => {
  const s = engine.getState();
  return { question: s.currentQuestionId, section: s.currentSectionId, index: s.footprintIndex };
};

describe("conversational: a step is a question", () => {
  it("refuses a step that was never reached, and changes nothing", () => {
    const engine = engineFor("conversational");
    const before = engine.getState();

    expect(engine.canGoToStep("e1")).toBe(false);
    expect(engine.goToStep("e1")).toBe(false);
    expect(engine.getState()).toBe(before);
  });

  it("refuses an id that is not a step", () => {
    const engine = engineFor("conversational");

    expect(engine.goToStep("nope")).toBe(false);
    expect(engine.goToStep("plan")).toBe(false);
  });

  it("goes back to a step on the path", () => {
    const engine = walkedConversational();
    engine.goToStep("e1");

    expect(engine.goToStep("name")).toBe(true);
    expect(where(engine)).toEqual({ question: "name", section: "plan", index: 0 });
    expect(engine.getState().footprint).toEqual(["name", "tier", "e1", "done"]);
  });

  it("goes forward along the path when every step on the way is still valid", () => {
    const engine = walkedConversational();

    expect(engine.goToStep("done")).toBe(true);
    expect(where(engine)).toEqual({ question: "done", section: "end", index: 3 });
  });

  it("will not skip forward past a step that is no longer valid", () => {
    const engine = walkedConversational();
    engine.goToStep("name");
    engine.setValue("name", "");

    expect(engine.canGoToStep("e1")).toBe(false);
    expect(engine.goToStep("e1")).toBe(false);
    expect(where(engine).question).toBe("name");
  });

  it("refuses a step on a branch the respondent abandoned", () => {
    const engine = walkedConversational();
    engine.setValue("tier", "basic");

    expect(engine.getState().footprint).toEqual(["name", "tier"]);
    expect(engine.goToStep("e1")).toBe(false);
  });

  it("refuses a step on the path that an answer has since hidden", () => {
    const sections: Section[] = [
      {
        id: "a",
        title: "A",
        questions: [
          text("q1"),
          text("q2", { showIf: { field: "q3", operator: "neq", value: "hide" } }),
          text("q3"),
        ],
      },
    ];
    const engine = engineFor("conversational", sections);
    engine.nextQuestion();
    engine.nextQuestion();
    engine.setValue("q3", "hide");

    expect(engine.goToStep("q2")).toBe(false);
    expect(engine.goToStep("q1")).toBe(true);
  });

  it("going to the current step is allowed and changes nothing", () => {
    const engine = engineFor("conversational");

    expect(engine.goToStep("name")).toBe(true);
    expect(where(engine)).toEqual({ question: "name", section: "plan", index: 0 });
  });
});

describe("stepped: a step is a section", () => {
  function walkedStepped() {
    const engine = engineFor("stepped");
    engine.setValue("name", "Ada");
    engine.setValue("tier", "enterprise");
    engine.nextSection();
    engine.nextSection();
    engine.prevSection();
    engine.prevSection();
    return engine;
  }

  it("refuses a section never reached, and question ids", () => {
    const engine = engineFor("stepped");

    expect(engine.goToStep("ent")).toBe(false);
    expect(engine.goToStep("name")).toBe(false);
  });

  it("goes back and forward along the path", () => {
    const engine = walkedStepped();

    expect(engine.goToStep("end")).toBe(true);
    expect(where(engine)).toMatchObject({ section: "end", index: 2 });
    expect(engine.goToStep("plan")).toBe(true);
    expect(where(engine)).toMatchObject({ section: "plan", index: 0 });
  });

  it("will not skip forward past a section with an invalid answer", () => {
    const engine = walkedStepped();
    engine.setValue("name", "");

    expect(engine.goToStep("end")).toBe(false);
    expect(where(engine).section).toBe("plan");
  });
});

describe("classic mode has no steps", () => {
  it("refuses every id", () => {
    const engine = engineFor("classic");

    expect(engine.canGoToStep("plan")).toBe(false);
    expect(engine.goToStep("plan")).toBe(false);
  });
});
