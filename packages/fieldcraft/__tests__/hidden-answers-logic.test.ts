import { describe, it, expect } from "vitest";
import { createEngine, type FormEngineSchema } from "../src";

// Owner decision 2026-12-12: an answer the respondent can no longer see counts
// as unanswered for all logic (visibility, required, jump rules, calculations,
// scores), but stays stored, so changing back restores it.

const eq = (field: string, value: unknown) => ({ field, operator: "eq" as const, value });

function form(questions: unknown[], sections?: unknown[]): FormEngineSchema {
  return {
    id: "logic",
    version: "1.0.0",
    title: "Logic",
    submitAction: { type: "callback" },
    settings: { displayMode: "classic" },
    sections: sections ?? [{ id: "s", title: "S", questions }],
  } as unknown as FormEngineSchema;
}

const car = [
  { id: "has_car", type: "short_text", label: "Car?" },
  { id: "car_model", type: "short_text", label: "Model", showIf: eq("has_car", "yes") },
  {
    id: "insurer",
    type: "short_text",
    label: "Insurer",
    showIf: { field: "car_model", operator: "isNotEmpty" },
  },
  { id: "name", type: "short_text", label: "Name" },
];

const visible = (engine: ReturnType<typeof createEngine>) =>
  engine.getVisibleFields("s").map((q) => q.id);

describe("conditions on a hidden answer", () => {
  it("cascade: a question shown because of a hidden answer is hidden too", () => {
    const engine = createEngine(form(car), { telemetry: false });
    engine.setValues({ has_car: "yes", car_model: "Tesla", insurer: "Acme" });
    engine.setValue("has_car", "no");

    expect(visible(engine)).toEqual(["has_car", "name"]);
  });

  it("changing back brings the whole branch back, answers intact", () => {
    const engine = createEngine(form(car), { telemetry: false });
    engine.setValues({ has_car: "yes", car_model: "Tesla", insurer: "Acme" });
    engine.setValue("has_car", "no");
    engine.setValue("has_car", "yes");

    expect(visible(engine)).toEqual(["has_car", "car_model", "insurer", "name"]);
    expect(engine.getState().values).toMatchObject({ car_model: "Tesla", insurer: "Acme" });
  });

  it("activeValues holds what the respondent can see; values keeps everything", () => {
    const engine = createEngine(form(car), { telemetry: false });
    engine.setValues({ has_car: "yes", car_model: "Tesla", insurer: "Acme" });
    engine.setValue("has_car", "no");

    expect(engine.getState().activeValues).toEqual({ has_car: "no" });
    expect(engine.getState().values).toMatchObject({ car_model: "Tesla", insurer: "Acme" });
  });

  it("a section shown because of a hidden answer is hidden too", () => {
    const engine = createEngine(
      form(
        [],
        [
          { id: "s", title: "S", questions: car.slice(0, 2) },
          { id: "cover", title: "Cover", showIf: eq("car_model", "Tesla"), questions: [car[3]] },
        ],
      ),
      { telemetry: false },
    );
    engine.setValues({ has_car: "yes", car_model: "Tesla" });
    expect(engine.getVisibleSections().map((s) => s.id)).toEqual(["s", "cover"]);

    engine.setValue("has_car", "no");
    expect(engine.getVisibleSections().map((s) => s.id)).toEqual(["s"]);
  });

  it("a requirement that depends on a hidden answer no longer applies", () => {
    const engine = createEngine(
      form([
        ...car.slice(0, 2),
        { id: "plate", type: "short_text", label: "Plate", required: eq("car_model", "Tesla") },
      ]),
      { telemetry: false },
    );
    engine.setValues({ has_car: "yes", car_model: "Tesla" });
    expect(engine.validate().errors.plate).toBeDefined();

    engine.setValue("has_car", "no");
    expect(engine.validate().errors.plate).toBeUndefined();
  });
});

describe("calculations and scores", () => {
  const costs = [
    { id: "has_car", type: "short_text", label: "Car?" },
    { id: "base", type: "number", label: "Base" },
    { id: "car_cost", type: "number", label: "Car cost", showIf: eq("has_car", "yes") },
    {
      id: "total",
      type: "calculated",
      label: "Total",
      config: { type: "calculated", expression: "{base} + {car_cost}" },
    },
  ];

  it("a hidden answer counts as unanswered in a calculation", () => {
    const never = createEngine(form(costs), { telemetry: false });
    never.setValues({ has_car: "no", base: 10 });

    const hidden = createEngine(form(costs), { telemetry: false });
    hidden.setValues({ has_car: "yes", base: 10, car_cost: 5 });
    hidden.setValue("has_car", "no");

    expect(hidden.getState().values.total).toEqual(never.getState().values.total);
  });

  it("changing back puts it back in the calculation", () => {
    const engine = createEngine(form(costs), { telemetry: false });
    engine.setValues({ has_car: "yes", base: 10, car_cost: 5 });
    engine.setValue("has_car", "no");
    engine.setValue("has_car", "yes");

    expect(engine.getState().values.total).toBe(15);
  });

  it("totalScore counts only visible scoring questions, while the form is open", () => {
    const scoring = (id: string, score: number, showIf?: unknown) => ({
      id,
      type: "scoring",
      label: id,
      ...(showIf ? { showIf } : {}),
      config: { type: "scoring", options: [{ label: "X", value: "x", score }] },
    });
    const engine = createEngine(
      form([
        { id: "gate", type: "short_text", label: "Gate" },
        scoring("q1", 3),
        scoring("q2", 5, eq("gate", "open")),
      ]),
      { telemetry: false },
    );
    engine.setValues({ gate: "open", q1: "x", q2: "x" });
    expect(engine.getState().totalScore).toBe(8);

    engine.setValue("gate", "closed");
    expect(engine.getState().totalScore).toBe(3);
    expect(engine.getState().scores).toEqual({ q1: 3 });
  });
});

describe("conditions that depend on each other", () => {
  it("settle even when hiding one would show another (no endless loop)", () => {
    // a shows when b is empty; b shows when a is empty. Both answered.
    const engine = createEngine(
      form([
        { id: "a", type: "short_text", label: "A", showIf: { field: "b", operator: "isEmpty" } },
        { id: "b", type: "short_text", label: "B", showIf: { field: "a", operator: "isEmpty" } },
      ]),
      { telemetry: false },
    );
    expect(() => engine.setValues({ a: "1", b: "2" })).not.toThrow();
    expect(Array.isArray(engine.getVisibleFields("s"))).toBe(true);
  });
});
