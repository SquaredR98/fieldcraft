import { describe, it, expect } from "vitest";
import { createEngine } from "../src/engine/create-engine";
import type { FormEngineSchema, Section } from "../src/types/schema";

// Conversational nextQuestion() must leave a section the same way stepped
// mode does: through `onExit`. It used to walk every visible question in
// schema order, so a branching form walked into sections it should skip.

function conversational(sections: Section[]): FormEngineSchema {
  return {
    id: "conv-jumps",
    version: "1.0.0",
    title: "Jumps",
    submitAction: { type: "callback" },
    settings: { displayMode: "conversational" },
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
  questions: [{ id: "g1", type: "short_text", label: "G1" }],
};
const enterprise: Section = {
  id: "enterprise",
  title: "Enterprise",
  questions: [{ id: "e1", type: "short_text", label: "E1" }],
};
const wrapUp: Section = {
  id: "wrap",
  title: "Wrap",
  questions: [{ id: "w1", type: "short_text", label: "W1" }],
};

const toEnterprise = {
  rules: [
    {
      condition: { field: "tier", operator: "eq" as const, value: "enterprise" },
      jumpTo: "enterprise",
    },
  ],
};

/** A section the respondent can land on but never answers anything in. */
function displayOnlySection(id: string, exitTo: string): Section {
  return {
    id,
    title: id,
    questions: [
      { id: `${id}_note`, type: "info_block", label: "Note", config: { type: "info_block", content: "Hi" } },
    ],
    onExit: { rules: [], default: exitTo },
  };
}

/** Advance from the first question to `tier` (the last in "plan"). */
function atTier(schema: FormEngineSchema, tier: string) {
  const engine = createEngine(schema, {});
  engine.setValue("name", "Ada");
  expect(engine.nextQuestion()).toBe(true);
  engine.setValue("tier", tier);
  expect(engine.getState().currentQuestionId).toBe("tier");
  return engine;
}

describe("conversational nextQuestion() honours section exit rules", () => {
  it("crosses a section boundary in schema order when there are no rules", () => {
    const engine = atTier(conversational([plan(), general, enterprise]), "basic");

    expect(engine.nextQuestion()).toBe(true);
    expect(engine.getState().currentQuestionId).toBe("g1");
  });

  it("follows a matched rule and skips the sections in between", () => {
    const engine = atTier(conversational([plan(toEnterprise), general, enterprise]), "enterprise");

    expect(engine.nextQuestion()).toBe(true);
    expect(engine.getState().currentQuestionId).toBe("e1");
  });

  it("uses `default` when no rule matches", () => {
    const engine = atTier(
      conversational([plan({ ...toEnterprise, default: "wrap" }), general, enterprise, wrapUp]),
      "basic",
    );

    expect(engine.nextQuestion()).toBe(true);
    expect(engine.getState().currentQuestionId).toBe("w1");
  });

  it("falls through to the next visible section when no rule matches and there is no default", () => {
    const engine = atTier(conversational([plan(toEnterprise), general, enterprise]), "basic");

    expect(engine.nextQuestion()).toBe(true);
    expect(engine.getState().currentQuestionId).toBe("g1");
  });

  it("ignores a matched rule whose target section is hidden, using `default` instead", () => {
    const hiddenEnterprise: Section = {
      ...enterprise,
      showIf: { field: "name", operator: "eq", value: "never" },
    };
    const engine = atTier(
      conversational([
        plan({ ...toEnterprise, default: "wrap" }),
        general,
        hiddenEnterprise,
        wrapUp,
      ]),
      "enterprise",
    );

    expect(engine.nextQuestion()).toBe(true);
    expect(engine.getState().currentQuestionId).toBe("w1");
  });

  it("does not fire exit rules before the last question of the section", () => {
    const engine = createEngine(conversational([plan(toEnterprise), general, enterprise]), {});
    // The rule already matches, but we are on the FIRST question of "plan".
    engine.setValue("tier", "enterprise");
    engine.setValue("name", "Ada");

    expect(engine.nextQuestion()).toBe(true);
    expect(engine.getState().currentQuestionId).toBe("tier");
  });

  it("treats the last VISIBLE question as the exit point when trailing ones are hidden", () => {
    const withHiddenTail: Section = {
      ...plan(toEnterprise),
      questions: [
        ...plan().questions,
        {
          id: "hidden_tail",
          type: "short_text",
          label: "Hidden",
          showIf: { field: "name", operator: "eq", value: "never" },
        },
      ],
    };
    const engine = atTier(conversational([withHiddenTail, general, enterprise]), "enterprise");

    expect(engine.nextQuestion()).toBe(true);
    expect(engine.getState().currentQuestionId).toBe("e1");
  });

  it("passes through a target section that has no visible input questions", () => {
    const displayOnly = displayOnlySection("interstitial", "wrap");
    const toInterstitial = {
      rules: [
        {
          condition: { field: "tier", operator: "eq" as const, value: "enterprise" },
          jumpTo: "interstitial",
        },
      ],
    };
    const engine = atTier(
      conversational([plan(toInterstitial), general, displayOnly, wrapUp]),
      "enterprise",
    );

    expect(engine.nextQuestion()).toBe(true);
    expect(engine.getState().currentQuestionId).toBe("w1");
  });

  it("does not hang on a cycle of sections with no input questions", () => {
    const emptyA = displayOnlySection("emptyA", "emptyB");
    const emptyB = displayOnlySection("emptyB", "emptyA");
    const engine = atTier(
      conversational([plan({ rules: [], default: "emptyA" }), emptyA, emptyB, general]),
      "basic",
    );

    expect(engine.nextQuestion()).toBe(false);
    expect(engine.getState().currentQuestionId).toBe("tier");
  });

  it("reports canGoNextQuestion=false when the exit resolves nowhere", () => {
    // The renderer shows Submit instead of Next off this flag, so it must
    // agree with what nextQuestion() would actually do.
    const emptyA = displayOnlySection("emptyA", "emptyB");
    const emptyB = displayOnlySection("emptyB", "emptyA");
    const engine = atTier(
      conversational([plan({ rules: [], default: "emptyA" }), emptyA, emptyB, general]),
      "basic",
    );

    expect(engine.getState().canGoNextQuestion).toBe(false);
  });

  it("reports canGoNextQuestion=true on a section's last question when a jump leads on", () => {
    const engine = atTier(conversational([plan(toEnterprise), general, enterprise]), "enterprise");

    expect(engine.getState().canGoNextQuestion).toBe(true);
  });

  it("allows a deliberate backward jump to an earlier section", () => {
    const review: Section = {
      id: "review",
      title: "Review",
      questions: [{ id: "redo", type: "short_text", label: "Redo?" }],
      onExit: {
        rules: [{ condition: { field: "redo", operator: "eq", value: "yes" }, jumpTo: "plan" }],
      },
    };
    const engine = atTier(conversational([plan(), review, wrapUp]), "basic");
    expect(engine.nextQuestion()).toBe(true); // → redo
    engine.setValue("redo", "yes");

    expect(engine.nextQuestion()).toBe(true);
    expect(engine.getState().currentQuestionId).toBe("name");
    expect(engine.getState().currentSectionId).toBe("plan");
  });

  it("allows a rule that repeats the current section from its first question", () => {
    const repeatPlan = plan({
      rules: [{ condition: { field: "tier", operator: "eq", value: "again" }, jumpTo: "plan" }],
    });
    const engine = atTier(conversational([repeatPlan, general]), "again");

    expect(engine.nextQuestion()).toBe(true);
    expect(engine.getState().currentQuestionId).toBe("name");
  });

  it("returns false and stays put on the last question of the form", () => {
    const engine = atTier(conversational([plan()]), "basic");

    expect(engine.nextQuestion()).toBe(false);
    expect(engine.getState().currentQuestionId).toBe("tier");
  });

  it("moves the section state to the jump target, not the skipped section", () => {
    const engine = atTier(conversational([plan(toEnterprise), general, enterprise]), "enterprise");
    engine.nextQuestion();

    const state = engine.getState();
    expect(state.currentSectionId).toBe("enterprise");
    expect(state.visitedSectionIds).toContain("enterprise");
    expect(state.visitedSectionIds).not.toContain("general");
  });

  it("still refuses to leave the section when the current question is invalid", () => {
    const requiredTier: Section = {
      ...plan(toEnterprise),
      questions: [
        { id: "name", type: "short_text", label: "Name" },
        { id: "tier", type: "short_text", label: "Tier", required: true },
      ],
    };
    const engine = createEngine(conversational([requiredTier, general, enterprise]), {});
    engine.nextQuestion(); // → tier

    expect(engine.nextQuestion()).toBe(false);
    expect(engine.getState().currentQuestionId).toBe("tier");
    expect(engine.getState().errors.tier?.length).toBeGreaterThan(0);
  });
});
