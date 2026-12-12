import { describe, it, expect, vi } from "vitest";
import { createEngine, type FormEngineSchema, type FormResponse } from "../src";

// Owner decision 2026-12-12: when a respondent goes back and changes
// direction, the answers on the abandoned branch are not submitted. While the
// form is open they are hidden, not deleted, so changing back restores them,
// and drafts keep them. Only the response is filtered.

const hasCar = { field: "has_car", operator: "eq" as const, value: "yes" };

function carForm(displayMode: string): FormEngineSchema {
  return {
    id: "car",
    version: "1.0.0",
    title: "Car",
    submitAction: { type: "callback" },
    settings: { displayMode },
    sections: [
      {
        id: "you",
        title: "You",
        questions: [
          { id: "has_car", type: "short_text", label: "Do you have a car?" },
          { id: "car_model", type: "short_text", label: "Which model?", showIf: hasCar },
          { id: "name", type: "short_text", label: "Name" },
        ],
      },
    ],
  } as unknown as FormEngineSchema;
}

type Engine = ReturnType<typeof createEngine>;

async function submitted(engine: Engine, onSubmit: ReturnType<typeof vi.fn>) {
  const result = await engine.submit();
  expect(result.success).toBe(true);
  return onSubmit.mock.calls[0][0] as FormResponse;
}

describe("a hidden question's answer", () => {
  it("classic: is not submitted", async () => {
    const onSubmit = vi.fn();
    const engine = createEngine(carForm("classic"), { onSubmit, telemetry: false });
    engine.setValues({ has_car: "yes", car_model: "Tesla", name: "Ada" });
    engine.setValue("has_car", "no");

    const response = await submitted(engine, onSubmit);
    expect(response.values).toEqual({ has_car: "no", name: "Ada" });
  });

  it("conversational: is not submitted", async () => {
    const onSubmit = vi.fn();
    const engine = createEngine(carForm("conversational"), { onSubmit, telemetry: false });
    engine.setValue("has_car", "yes");
    engine.nextQuestion();
    engine.setValue("car_model", "Tesla");
    engine.prevQuestion();
    engine.setValue("has_car", "no");
    engine.nextQuestion();
    expect(engine.getState().currentQuestionId).toBe("name");
    engine.setValue("name", "Ada");

    const response = await submitted(engine, onSubmit);
    expect(response.values).toEqual({ has_car: "no", name: "Ada" });
  });

  it("is kept while the form is open, so changing back restores it", async () => {
    const onSubmit = vi.fn();
    const engine = createEngine(carForm("classic"), { onSubmit, telemetry: false });
    engine.setValues({ has_car: "yes", car_model: "Tesla", name: "Ada" });
    engine.setValue("has_car", "no");
    expect(engine.getState().values.car_model).toBe("Tesla");

    engine.setValue("has_car", "yes");
    const response = await submitted(engine, onSubmit);
    expect(response.values.car_model).toBe("Tesla");
  });

  it("stays in a draft, so resuming and changing back restores it", async () => {
    const store = new Map<string, string>();
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      value: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => store.set(k, v),
        removeItem: (k: string) => store.delete(k),
      },
    });
    try {
      // Drafts are keyed by session, so the resuming engine reuses the token.
      const options = { telemetry: false, sessionToken: "s" };
      const first = createEngine(carForm("classic"), options);
      first.setValues({ has_car: "yes", car_model: "Tesla" });
      first.setValue("has_car", "no");
      await first.saveDraft();

      const resumed = createEngine(carForm("classic"), options);
      expect(await resumed.loadDraft()).toBe(true);
      resumed.setValue("has_car", "yes");
      expect(resumed.getState().values.car_model).toBe("Tesla");
    } finally {
      delete (globalThis as { localStorage?: Storage }).localStorage;
    }
  });
});

const route = (value: string) => ({ field: "tier", operator: "eq" as const, value });

/** Plan → Enterprise when tier = enterprise, otherwise Plan → General. Both end at Wrap up. */
const routed = {
  id: "routed",
  version: "1.0.0",
  title: "Routed",
  submitAction: { type: "callback" },
  settings: { displayMode: "stepped" },
  sections: [
    {
      id: "plan",
      title: "Plan",
      questions: [{ id: "tier", type: "short_text", label: "Tier" }],
      onExit: { rules: [{ condition: route("enterprise"), jumpTo: "enterprise" }] },
    },
    {
      id: "general",
      title: "General",
      questions: [{ id: "g1", type: "short_text", label: "General" }],
      onExit: { rules: [], default: "end" },
    },
    {
      id: "enterprise",
      title: "Enterprise",
      questions: [{ id: "e1", type: "short_text", label: "Company" }],
    },
    { id: "end", title: "Wrap up", questions: [{ id: "done", type: "short_text", label: "Done" }] },
  ],
} as unknown as FormEngineSchema;

describe("a section the final path skips", () => {
  it("stepped: its answers are not submitted", async () => {
    const onSubmit = vi.fn();
    const engine = createEngine(routed, { onSubmit, telemetry: false });

    engine.setValue("tier", "enterprise");
    engine.nextSection();
    engine.setValue("e1", "Acme");
    engine.prevSection();
    engine.setValue("tier", "small");
    engine.nextSection();
    engine.setValue("g1", "general answer");
    engine.nextSection();
    engine.setValue("done", "no");
    expect(engine.getState().currentSectionId).toBe("end");

    const response = await submitted(engine, onSubmit);
    expect(response.values).toEqual({ tier: "small", g1: "general answer", done: "no" });
  });
});

describe("what the filter leaves alone", () => {
  it("values that belong to no question (passed through prefill) are kept", async () => {
    const onSubmit = vi.fn();
    const engine = createEngine(carForm("classic"), {
      onSubmit,
      telemetry: false,
      initialValues: { utm_source: "newsletter" },
    });
    engine.setValue("has_car", "no");

    const response = await submitted(engine, onSubmit);
    expect(response.values.utm_source).toBe("newsletter");
  });

  it("beforeSubmit sees the filtered response", async () => {
    const beforeSubmit = vi.fn((r: FormResponse) => r);
    const engine = createEngine(carForm("classic"), { beforeSubmit, telemetry: false });
    engine.setValues({ has_car: "yes", car_model: "Tesla" });
    engine.setValue("has_car", "no");

    await engine.submit();
    expect(beforeSubmit.mock.calls[0][0].values).not.toHaveProperty("car_model");
  });
});

describe("scores", () => {
  const scored = {
    id: "scored",
    version: "1.0.0",
    title: "Scored",
    submitAction: { type: "callback" },
    settings: { displayMode: "classic" },
    sections: [
      {
        id: "s",
        title: "S",
        questions: [
          { id: "gate", type: "short_text", label: "Gate" },
          {
            id: "q1",
            type: "scoring",
            label: "Q1",
            config: { type: "scoring", options: [{ label: "A", value: "a", score: 3 }] },
          },
          {
            id: "q2",
            type: "scoring",
            label: "Q2",
            showIf: { field: "gate", operator: "eq", value: "open" },
            config: { type: "scoring", options: [{ label: "B", value: "b", score: 5 }] },
          },
        ],
      },
    ],
  } as unknown as FormEngineSchema;

  it("count only scoring questions on the final path", async () => {
    const onSubmit = vi.fn();
    const engine = createEngine(scored, { onSubmit, telemetry: false });
    engine.setValues({ gate: "open", q1: "a", q2: "b" });
    engine.setValue("gate", "closed");

    const response = await submitted(engine, onSubmit);
    expect(response.scores).toEqual({ q1: 3 });
    expect(response.totalScore).toBe(3);
  });
});
