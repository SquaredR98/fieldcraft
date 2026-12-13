import { describe, it, expect } from "vitest";
import { createEngine, type FormEngineSchema } from "../src/index";

// The step counter follows the respondent's path (owner, open since
// 2026-12-12): position along the footprint, out of that plus the steps the
// current answers lead to. Before, it counted every visible step, so after a
// jump past section B a respondent on their second step read "3 of 3".

const when = (field: string, value: string) => ({ field, operator: "eq" as const, value });
const text = (id: string) => ({ id, type: "short_text" as const, label: id });

function schema(displayMode: "stepped" | "conversational"): FormEngineSchema {
  return {
    id: "pp",
    version: "1.0.0",
    title: "Path progress",
    submitAction: { type: "callback" },
    settings: { displayMode },
    sections: [
      {
        id: "a",
        title: "A",
        questions: [text("skip")],
        onExit: { rules: [{ condition: when("skip", "yes"), jumpTo: "c" }] },
      },
      { id: "b", title: "B", questions: [text("b1"), text("b2")] },
      { id: "c", title: "C", questions: [text("c1")] },
    ],
  } as unknown as FormEngineSchema;
}

const progress = (e: ReturnType<typeof createEngine>, mode: "stepped" | "conversational") => {
  const s = e.getState();
  return {
    step: `${s.stepNumber} of ${s.stepCount}`,
    percent: mode === "stepped" ? s.progressPercent : s.questionProgressPercent,
  };
};

describe("stepped: the counter follows the path", () => {
  const next = (e: ReturnType<typeof createEngine>) => e.nextSection();

  it("counts every step ahead while nothing skips", () => {
    const e = createEngine(schema("stepped"), { telemetry: false });
    expect(progress(e, "stepped")).toEqual({ step: "1 of 3", percent: 33 });
  });

  it("an answer that will skip shortens the count at once", () => {
    const e = createEngine(schema("stepped"), { telemetry: false });
    e.setValue("skip", "yes");
    expect(progress(e, "stepped")).toEqual({ step: "1 of 2", percent: 50 });
  });

  it("after the jump: the second step of two, not the third of three", () => {
    const e = createEngine(schema("stepped"), { telemetry: false });
    e.setValue("skip", "yes");
    next(e);
    expect(e.getState().currentSectionId).toBe("c");
    expect(progress(e, "stepped")).toEqual({ step: "2 of 2", percent: 100 });
  });

  it("Back goes down the path", () => {
    const e = createEngine(schema("stepped"), { telemetry: false });
    e.setValue("skip", "yes");
    next(e);
    e.prevSection();
    expect(progress(e, "stepped")).toEqual({ step: "1 of 2", percent: 50 });
  });
});

describe("conversational: the counter follows the path", () => {
  it("after the jump: the second question of two", () => {
    const e = createEngine(schema("conversational"), { telemetry: false });
    expect(progress(e, "conversational")).toEqual({ step: "1 of 4", percent: 25 });
    e.setValue("skip", "yes");
    expect(progress(e, "conversational")).toEqual({ step: "1 of 2", percent: 50 });
    e.nextQuestion();
    expect(e.getState().currentQuestionId).toBe("c1");
    expect(progress(e, "conversational")).toEqual({ step: "2 of 2", percent: 100 });
  });
});

describe("classic", () => {
  it("has no steps: 0 of 0", () => {
    const e = createEngine(
      { ...schema("stepped"), settings: { displayMode: "classic" } } as FormEngineSchema,
      {
        telemetry: false,
      },
    );
    expect([e.getState().stepNumber, e.getState().stepCount]).toEqual([0, 0]);
  });
});
