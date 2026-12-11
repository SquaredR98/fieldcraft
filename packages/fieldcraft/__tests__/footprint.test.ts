import { describe, it, expect } from "vitest";
import { createEngine } from "../src/engine/create-engine";
import type { FormEngineSchema, Section } from "../src/types/schema";

// The footprint is the path the respondent actually took through a
// conversational form: question ids only, in order, with a cursor for where
// they are on it now. Ids can repeat, because a backward jump revisits.

function form(sections: Section[], displayMode: "conversational" | "stepped" | "classic" = "conversational"): FormEngineSchema {
  return {
    id: "footprint",
    version: "1.0.0",
    title: "Footprint",
    submitAction: { type: "callback" },
    settings: { displayMode },
    sections,
  };
}

const plan = (onExit?: Section["onExit"]): Section => ({
  id: "plan",
  title: "Plan",
  questions: [
    { id: "name", type: "short_text", label: "Name" },
    { id: "tier", type: "short_text", label: "Tier" },
  ],
  onExit,
});
const general: Section = {
  id: "general",
  title: "General",
  questions: [
    { id: "g1", type: "short_text", label: "G1" },
    { id: "g2", type: "short_text", label: "G2" },
  ],
};
const enterprise: Section = {
  id: "enterprise",
  title: "Enterprise",
  questions: [{ id: "e1", type: "short_text", label: "E1" }],
};
const toEnterprise = {
  rules: [{ condition: { field: "tier", operator: "eq" as const, value: "enterprise" }, jumpTo: "enterprise" }],
};
const branching = () => form([plan(toEnterprise), general, enterprise]);

/** name → tier → (answer tier) → next. */
function walk(engine: ReturnType<typeof createEngine>, tier: string) {
  engine.setValue("name", "Ada");
  engine.nextQuestion();
  engine.setValue("tier", tier);
  engine.nextQuestion();
}

const fp = (engine: ReturnType<typeof createEngine>) => {
  const s = engine.getState();
  return { path: s.footprint, at: s.footprintIndex, current: s.currentQuestionId };
};

describe("footprint — recording", () => {
  it("starts on the first question", () => {
    const engine = createEngine(branching(), {});

    expect(fp(engine)).toEqual({ path: ["name"], at: 0, current: "name" });
  });

  it("holds sections in stepped mode and nothing in classic mode", () => {
    // Changed in 2.0 Phase 4: stepped mode records its path too (a step is a
    // section). Classic mode has no steps. See footprint-stepped.test.ts.
    const stepped = createEngine(form([plan(), general], "stepped"), {}).getState();
    expect(stepped.footprint).toEqual(["plan"]);
    expect(stepped.footprintIndex).toBe(0);

    const classic = createEngine(form([plan(), general], "classic"), {}).getState();
    expect(classic.footprint).toEqual([]);
    expect(classic.footprintIndex).toBe(-1);
  });

  it("records each successful advance", () => {
    const engine = createEngine(branching(), {});
    walk(engine, "basic");
    engine.nextQuestion();

    expect(fp(engine)).toEqual({ path: ["name", "tier", "g1", "g2"], at: 3, current: "g2" });
  });

  it("does not change when an advance is refused", () => {
    const engine = createEngine(
      form([{ id: "s", title: "S", questions: [{ id: "req", type: "short_text", label: "R", required: true }, { id: "b", type: "short_text", label: "B" }] }]),
      {},
    );

    expect(engine.nextQuestion()).toBe(false);
    expect(fp(engine)).toEqual({ path: ["req"], at: 0, current: "req" });
  });

  it("records a jump as taken, leaving the skipped section out", () => {
    const engine = createEngine(branching(), {});
    walk(engine, "enterprise");

    expect(fp(engine).path).toEqual(["name", "tier", "e1"]);
  });
});

describe("footprint — back", () => {
  it("moves the cursor back and keeps the path ahead", () => {
    const engine = createEngine(branching(), {});
    walk(engine, "basic");

    expect(engine.prevQuestion()).toBe(true);
    expect(fp(engine)).toEqual({ path: ["name", "tier", "g1"], at: 1, current: "tier" });
  });

  it("returns to the question before a jump, not into the skipped section", () => {
    const engine = createEngine(branching(), {});
    walk(engine, "enterprise");

    engine.prevQuestion();

    expect(engine.getState().currentQuestionId).toBe("tier");
    expect(engine.getState().currentSectionId).toBe("plan");
  });

  it("returns false at the start of the path", () => {
    const engine = createEngine(branching(), {});

    expect(engine.getState().canGoPrevQuestion).toBe(false);
    expect(engine.prevQuestion()).toBe(false);
    expect(fp(engine)).toEqual({ path: ["name"], at: 0, current: "name" });
  });

  it("keeps the section state in step when going back across a boundary", () => {
    const engine = createEngine(branching(), {});
    walk(engine, "basic");
    expect(engine.getState().currentSectionId).toBe("general");

    engine.prevQuestion();

    expect(engine.getState().currentSectionId).toBe("plan");
  });

  it("follows the same path forward again without duplicating it", () => {
    const engine = createEngine(branching(), {});
    walk(engine, "basic");
    engine.prevQuestion();

    engine.nextQuestion();

    expect(fp(engine)).toEqual({ path: ["name", "tier", "g1"], at: 2, current: "g1" });
  });
});

describe("footprint — changing an earlier answer", () => {
  it("cuts the path after the changed question when the route changes", () => {
    const engine = createEngine(branching(), {});
    walk(engine, "enterprise");
    engine.prevQuestion();

    engine.setValue("tier", "basic");

    expect(fp(engine)).toEqual({ path: ["name", "tier"], at: 1, current: "tier" });
    engine.nextQuestion();
    expect(fp(engine).path).toEqual(["name", "tier", "g1"]);
  });

  it("keeps the path ahead when the change does not alter the route", () => {
    const engine = createEngine(branching(), {});
    walk(engine, "enterprise");
    engine.prevQuestion();
    engine.prevQuestion();

    engine.setValue("name", "Grace");

    expect(fp(engine)).toEqual({ path: ["name", "tier", "e1"], at: 0, current: "name" });
  });

  it("drops entries ahead that a change has hidden", () => {
    const engine = createEngine(
      form([
        {
          id: "s",
          title: "S",
          questions: [
            { id: "a", type: "short_text", label: "A" },
            { id: "b", type: "short_text", label: "B", showIf: { field: "a", operator: "neq", value: "skip" } },
            { id: "c", type: "short_text", label: "C" },
          ],
        },
      ]),
      {},
    );
    engine.nextQuestion();
    engine.nextQuestion();
    engine.prevQuestion();
    engine.prevQuestion();

    engine.setValue("a", "skip");

    expect(fp(engine).path).toEqual(["a"]);
    engine.nextQuestion();
    expect(fp(engine).path).toEqual(["a", "c"]);
  });

  it("never rewrites the past: Back skips an entry behind that is now hidden", () => {
    const engine = createEngine(
      form([
        {
          id: "s",
          title: "S",
          questions: [
            { id: "a", type: "short_text", label: "A" },
            { id: "b", type: "short_text", label: "B", showIf: { field: "c", operator: "neq", value: "hide-b" } },
            { id: "c", type: "short_text", label: "C" },
          ],
        },
      ]),
      {},
    );
    engine.nextQuestion();
    engine.nextQuestion();

    engine.setValue("c", "hide-b");

    expect(fp(engine).path).toEqual(["a", "b", "c"]);
    expect(engine.prevQuestion()).toBe(true);
    expect(engine.getState().currentQuestionId).toBe("a");
  });

  it("keeps the answers of questions it cuts", () => {
    const engine = createEngine(branching(), {});
    walk(engine, "enterprise");
    engine.setValue("e1", "big company");
    engine.prevQuestion();

    engine.setValue("tier", "basic");

    expect(fp(engine).path).toEqual(["name", "tier"]);
    expect(engine.getState().values.e1).toBe("big company");
  });
});

describe("footprint — integrity", () => {
  it("records a deliberate loop, and Back retraces it in order", () => {
    const engine = createEngine(
      form([
        plan(),
        {
          id: "review",
          title: "Review",
          questions: [{ id: "redo", type: "short_text", label: "Redo?" }],
          onExit: { rules: [{ condition: { field: "redo", operator: "eq", value: "yes" }, jumpTo: "plan" }] },
        },
      ]),
      {},
    );
    walk(engine, "basic");
    engine.setValue("redo", "yes");
    engine.nextQuestion();

    expect(fp(engine)).toEqual({ path: ["name", "tier", "redo", "name"], at: 3, current: "name" });
    // Schema order says "first question, no Back"; the path says otherwise.
    expect(engine.getState().canGoPrevQuestion).toBe(true);
    engine.prevQuestion();
    expect(fp(engine)).toEqual({ path: ["name", "tier", "redo", "name"], at: 2, current: "redo" });
  });

  it("resets to the first question with resetForm", () => {
    const engine = createEngine(branching(), {});
    walk(engine, "enterprise");

    engine.resetForm();

    expect(fp(engine)).toEqual({ path: ["name"], at: 0, current: "name" });
    expect(engine.getState().currentSectionId).toBe("plan");
  });

  it("hands out a copy, so outside code cannot corrupt the path", () => {
    const engine = createEngine(branching(), {});
    walk(engine, "basic");

    (engine.getState().footprint as string[]).push("injected");
    engine.prevQuestion();
    engine.nextQuestion();

    expect(fp(engine).path).toEqual(["name", "tier", "g1"]);
  });

  it("keeps the cursor on the current question at every step", () => {
    const engine = createEngine(branching(), {});
    const consistent = () => {
      const s = engine.getState();
      expect(s.footprint[s.footprintIndex]).toBe(s.currentQuestionId);
    };

    consistent();
    walk(engine, "enterprise");
    consistent();
    engine.prevQuestion();
    consistent();
    engine.setValue("tier", "basic");
    consistent();
    engine.nextQuestion();
    consistent();
  });
});
