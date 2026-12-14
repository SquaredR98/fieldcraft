import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { createEngine } from "../src/engine/create-engine";
import type { FormEngineSchema, Section } from "../src/types/schema";

// Drafts carry the path. A resumed draft puts the respondent back on the
// exact path they took, at the exact step. The saved path is untrusted
// (localStorage, a server): it is checked against the restored answers and
// cut where they no longer lead; garbage falls back to the 1.x behaviour.

type Mode = "conversational" | "stepped";
const when = (field: string, value: unknown) => ({ field, operator: "eq" as const, value });
const text = (id: string) => ({ id, type: "short_text" as const, label: id });

const sections: Section[] = [
  {
    id: "plan",
    title: "Plan",
    questions: [text("name"), text("tier")],
    onExit: { rules: [{ condition: when("tier", "enterprise"), jumpTo: "ent" }] },
  },
  { id: "gen", title: "General", questions: [text("g1")], onExit: { rules: [], default: "end" } },
  { id: "ent", title: "Enterprise", questions: [text("e1")] },
  { id: "end", title: "End", questions: [text("done")] },
];

const schema = (mode: Mode): FormEngineSchema => ({
  id: `draft-path-${mode}`,
  version: "1.0.0",
  title: "Draft path",
  submitAction: { type: "callback" },
  settings: { displayMode: mode },
  sections,
});

const store = new Map<string, string>();
beforeEach(() => {
  store.clear();
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => store.set(k, v),
      removeItem: (k: string) => store.delete(k),
    },
  });
});
afterEach(() => {
  delete (globalThis as { localStorage?: Storage }).localStorage;
});

// Drafts are keyed by session, so the resuming engine reuses the token.
const open = (mode: Mode) => createEngine(schema(mode), { telemetry: false, sessionToken: "s" });

/** Edit the saved draft directly, as a tampered or stale store would. */
function editSaved(change: (draft: Record<string, unknown>) => void) {
  const [key, raw] = [...store.entries()][0];
  const draft = JSON.parse(raw);
  change(draft);
  store.set(key, JSON.stringify(draft));
}

async function resume(mode: Mode) {
  const engine = open(mode);
  await engine.loadDraft();
  return engine;
}

const at = (engine: ReturnType<typeof open>) => {
  const s = engine.getState();
  return {
    question: s.currentQuestionId,
    section: s.currentSectionId,
    footprint: s.footprint,
    index: s.footprintIndex,
  };
};

/** Stepped: plan → ent → end, then Back to ent. */
async function savedStepped() {
  const engine = open("stepped");
  engine.setValue("tier", "enterprise");
  engine.nextSection();
  engine.nextSection();
  engine.prevSection();
  await engine.saveDraft();
}

/** Conversational: name → tier → e1, then Back to tier. */
async function savedConversational() {
  const engine = open("conversational");
  engine.nextQuestion();
  engine.setValue("tier", "enterprise");
  engine.nextQuestion();
  engine.prevQuestion();
  await engine.saveDraft();
}

describe("a draft saves the path", () => {
  it("stores the footprint and where the respondent is on it", async () => {
    await savedStepped();
    const saved = JSON.parse([...store.values()][0]);

    expect(saved.footprint).toEqual(["plan", "ent", "end"]);
    expect(saved.footprintIndex).toBe(1);
  });
});

describe("resuming restores the exact path", () => {
  it("stepped: same path, same step, and Back follows the path", async () => {
    await savedStepped();
    const engine = await resume("stepped");

    expect(at(engine)).toMatchObject({
      section: "ent",
      footprint: ["plan", "ent", "end"],
      index: 1,
    });
    engine.prevSection();
    expect(at(engine)).toMatchObject({ section: "plan", index: 0 });
  });

  it("conversational: the exact question, in its section, and Next follows the path", async () => {
    await savedConversational();
    const engine = await resume("conversational");

    expect(at(engine)).toEqual({
      question: "tier",
      section: "plan",
      footprint: ["name", "tier", "e1"],
      index: 1,
    });
    engine.nextQuestion();
    expect(at(engine)).toMatchObject({ question: "e1", section: "ent", index: 2 });
  });
});

describe("the saved path is untrusted", () => {
  it("is cut where the restored answers no longer lead", async () => {
    await savedStepped();
    editSaved((d) => ((d.partialData as Record<string, unknown>).tier = "basic"));
    const engine = await resume("stepped");

    expect(at(engine)).toMatchObject({ section: "plan", footprint: ["plan"], index: 0 });
  });

  it("is ignored when it does not start at the first step", async () => {
    await savedStepped();
    editSaved((d) => (d.footprint = ["ent", "end"]));
    const engine = await resume("stepped");

    expect(at(engine)).toMatchObject({ section: "ent", footprint: ["ent"], index: 0 });
  });

  it.each<[string, unknown, unknown]>([
    ["not a list", "plan,ent", 1],
    ["not strings", [1, 2], 1],
    ["unknown ids", ["plan", "nowhere"], 1],
    ["a bad index", ["plan", "ent", "end"], "one"],
    ["a huge path", Array.from({ length: 20_000 }, () => "plan"), 0],
  ])("falls back without throwing when it is %s", async (_label, footprint, footprintIndex) => {
    await savedStepped();
    editSaved((d) => Object.assign(d, { footprint, footprintIndex }));
    const engine = await resume("stepped");

    expect(at(engine).section).toBe("ent");
    expect(at(engine).footprint).toEqual(["ent"]);
  });

  it("clamps a saved position beyond the end of the path", async () => {
    await savedStepped();
    editSaved((d) => (d.footprintIndex = 99));
    const engine = await resume("stepped");

    expect(at(engine)).toMatchObject({ section: "end", index: 2 });
  });
});

describe("drafts saved without a path (1.x)", () => {
  const withoutPath = () =>
    editSaved((d) => {
      delete d.footprint;
      delete d.footprintIndex;
    });

  it("stepped: resumes on the saved section, as before", async () => {
    await savedStepped();
    withoutPath();
    const engine = await resume("stepped");

    expect(at(engine)).toMatchObject({ section: "ent", footprint: ["ent"], index: 0 });
    expect(engine.getState().canGoPrev).toBe(true);
  });

  it("conversational: the current question is consistent with the saved section", async () => {
    await savedConversational();
    withoutPath();
    editSaved((d) => (d.currentSectionId = "ent"));
    const engine = await resume("conversational");

    expect(at(engine)).toMatchObject({ question: "e1", section: "ent", footprint: ["e1"] });
  });
});
