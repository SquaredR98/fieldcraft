import { describe, it, expect, afterEach } from "vitest";
import { createEngine } from "../src/engine/create-engine";
import type { FormEngineSchema, Section } from "../src/types/schema";

// Stepped mode: a step is a section, so the footprint is the sections the
// respondent was on, in order. Back retraces it, and an earlier answer that
// changes the route cuts the path where it no longer leads.

type Mode = "stepped" | "classic" | undefined;

const when = (field: string, value: unknown) => ({ field, operator: "eq" as const, value });

function form(sections: Section[], displayMode: Mode = "stepped"): FormEngineSchema {
  return {
    id: `stepped-${Math.random()}`,
    version: "1.0.0",
    title: "Stepped",
    submitAction: { type: "callback" },
    settings: displayMode ? { displayMode } : {},
    sections,
  };
}

const text = (id: string) => ({ id, type: "short_text" as const, label: id });

/** plan: tier = enterprise jumps to enterprise; otherwise general. Both lead to end. */
function routed(extra: Partial<Record<"general" | "end", Section["questions"]>> = {}): Section[] {
  return [
    {
      id: "plan",
      title: "Plan",
      questions: [text("tier")],
      onExit: { rules: [{ condition: when("tier", "enterprise"), jumpTo: "enterprise" }] },
    },
    {
      id: "general",
      title: "General",
      questions: [text("g1"), ...(extra.general ?? [])],
      onExit: { rules: [], default: "end" },
    },
    { id: "enterprise", title: "Enterprise", questions: [text("e1")] },
    { id: "end", title: "End", questions: [text("done"), ...(extra.end ?? [])] },
  ];
}

const at = (engine: ReturnType<typeof createEngine>) => {
  const s = engine.getState();
  return { section: s.currentSectionId, footprint: s.footprint, index: s.footprintIndex };
};

describe("the stepped footprint", () => {
  it("starts on the first section", () => {
    const engine = createEngine(form(routed()));

    expect(at(engine)).toEqual({ section: "plan", footprint: ["plan"], index: 0 });
    expect(engine.getState().canGoPrev).toBe(false);
  });

  it("treats a form with no display mode as stepped", () => {
    expect(createEngine(form(routed(), undefined)).getState().footprint).toEqual(["plan"]);
  });

  it("stays empty in classic mode, which has no steps", () => {
    const s = createEngine(form(routed(), "classic")).getState();

    expect(s.footprint).toEqual([]);
    expect(s.footprintIndex).toBe(-1);
  });

  it("records the route actually taken, jumps included", () => {
    const engine = createEngine(form(routed()));
    engine.setValue("tier", "enterprise");
    engine.nextSection();
    engine.nextSection();

    expect(at(engine)).toEqual({
      section: "end",
      footprint: ["plan", "enterprise", "end"],
      index: 2,
    });
    expect(engine.getState().canGoPrev).toBe(true);
  });

  it("does not record a blocked advance", () => {
    const sections = routed();
    sections[0].questions = [{ ...text("tier"), required: true }];
    const engine = createEngine(form(sections));

    expect(engine.nextSection()).toBe(false);
    expect(at(engine)).toEqual({ section: "plan", footprint: ["plan"], index: 0 });
  });
});

describe("Back retraces the path", () => {
  it("returns over a jump, not to the section before it in the schema", () => {
    const engine = createEngine(form(routed()));
    engine.setValue("tier", "enterprise");
    engine.nextSection();

    engine.prevSection();

    expect(at(engine)).toEqual({ section: "plan", footprint: ["plan", "enterprise"], index: 0 });
  });

  it("never returns to a branch the respondent abandoned", () => {
    const engine = createEngine(form(routed()));
    engine.setValue("tier", "basic");
    engine.nextSection(); // general
    engine.prevSection(); // plan
    engine.setValue("tier", "enterprise");
    engine.nextSection(); // enterprise

    engine.prevSection();

    expect(engine.getState().currentSectionId).toBe("plan");
  });

  it("Next after Back follows the path again", () => {
    const engine = createEngine(form(routed()));
    engine.setValue("tier", "enterprise");
    engine.nextSection();
    engine.nextSection();
    engine.prevSection();
    engine.prevSection();

    engine.nextSection();

    expect(at(engine)).toEqual({
      section: "enterprise",
      footprint: ["plan", "enterprise", "end"],
      index: 1,
    });
  });

  it("skips a section on the path that an answer has since hidden", () => {
    const sections = routed({ end: [text("skip_general")] });
    sections[1].showIf = { field: "skip_general", operator: "neq", value: "yes" };
    const engine = createEngine(form(sections));
    engine.setValue("tier", "basic");
    engine.nextSection(); // general
    engine.nextSection(); // end
    engine.setValue("skip_general", "yes");

    engine.prevSection();

    expect(engine.getState().currentSectionId).toBe("plan");
  });
});

describe("changing an answer reroutes", () => {
  it("cuts the path where it no longer leads", () => {
    const engine = createEngine(form(routed()));
    engine.setValue("tier", "enterprise");
    engine.nextSection();
    engine.nextSection();
    engine.prevSection();
    engine.prevSection();

    engine.setValue("tier", "basic");

    expect(at(engine)).toEqual({ section: "plan", footprint: ["plan"], index: 0 });
    engine.nextSection();
    expect(at(engine).footprint).toEqual(["plan", "general"]);
  });

  it("keeps the path when the change does not alter the route", () => {
    const engine = createEngine(form(routed()));
    engine.setValue("tier", "enterprise");
    engine.nextSection();
    engine.nextSection();
    engine.prevSection();
    engine.prevSection();

    engine.setValue("tier", "enterprise");

    expect(at(engine).footprint).toEqual(["plan", "enterprise", "end"]);
  });
});

describe("loops, jumps, reset and drafts", () => {
  it("records a section again when a backward jump revisits it", () => {
    const sections: Section[] = [
      { id: "a", title: "A", questions: [text("x")] },
      {
        id: "b",
        title: "B",
        questions: [text("again")],
        onExit: { rules: [{ condition: when("again", "yes"), jumpTo: "a" }] },
      },
      { id: "c", title: "C", questions: [text("y")] },
    ];
    const engine = createEngine(form(sections));
    engine.nextSection();
    engine.setValue("again", "yes");
    engine.nextSection();

    expect(at(engine)).toEqual({ section: "a", footprint: ["a", "b", "a"], index: 2 });
  });

  it("jumpTo a new section branches the path", () => {
    const engine = createEngine(form(routed()));

    engine.jumpTo("end");

    expect(at(engine)).toEqual({ section: "end", footprint: ["plan", "end"], index: 1 });
  });

  it("jumpTo a section earlier on the path moves back along it, keeping the rest", () => {
    const engine = createEngine(form(routed()));
    engine.setValue("tier", "enterprise");
    engine.nextSection();
    engine.nextSection();

    engine.jumpTo("plan");

    expect(at(engine)).toEqual({
      section: "plan",
      footprint: ["plan", "enterprise", "end"],
      index: 0,
    });
  });

  it("resetForm starts over on the first section", () => {
    const engine = createEngine(form(routed()));
    engine.setValue("tier", "enterprise");
    engine.nextSection();

    engine.resetForm();

    expect(at(engine)).toEqual({ section: "plan", footprint: ["plan"], index: 0 });
    expect(engine.getState().canGoPrev).toBe(false);
  });

  afterEach(() => {
    delete (globalThis as { localStorage?: Storage }).localStorage;
  });

  // Drafts carry the path (see draft-footprint.test.ts, which also covers
  // drafts saved without one).
  it("a restored draft resumes on the saved path, and Back follows it", async () => {
    // Drafts persist to localStorage, which this environment does not have.
    const store = new Map<string, string>();
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      value: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => store.set(k, v),
        removeItem: (k: string) => store.delete(k),
      },
    });
    const schema = form(routed());
    // Drafts are keyed by session, so the resuming engine reuses the token.
    const first = createEngine(schema, { sessionToken: "resume" });
    first.setValue("tier", "basic");
    first.nextSection();
    first.nextSection();
    await first.saveDraft();

    const second = createEngine(schema, { sessionToken: "resume" });
    await second.loadDraft();

    expect(at(second)).toEqual({ section: "end", footprint: ["plan", "general", "end"], index: 2 });
    expect(second.getState().canGoPrev).toBe(true);
    second.prevSection();
    expect(at(second)).toEqual({
      section: "general",
      footprint: ["plan", "general", "end"],
      index: 1,
    });
  });
});
