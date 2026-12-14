import { describe, it, expect, vi, afterEach } from "vitest";
import { createEngine, type FormEngineSchema } from "../../../packages/fieldcraft/src/index";
import { runScenario, runScenarioAsync, applyStep, applySteps, type Scenario } from "../src";

function schema(displayMode: "conversational" | "stepped" = "conversational"): FormEngineSchema {
  return {
    id: "runner-fixture",
    version: "1.0.0",
    title: "Runner fixture",
    submitAction: { type: "callback" },
    settings: { displayMode },
    sections: [
      {
        id: "s1",
        title: "One",
        questions: [
          { id: "name", type: "short_text", label: "Name", required: true },
          { id: "tier", type: "short_text", label: "Tier" },
        ],
      },
      { id: "s2", title: "Two", questions: [{ id: "city", type: "short_text", label: "City" }] },
      { id: "s3", title: "Three", questions: [{ id: "zip", type: "short_text", label: "Zip" }] },
    ],
  };
}

function scenario(steps: Scenario["steps"], overrides: Partial<Scenario> = {}): Scenario {
  return { id: "fixture", title: "Fixture", schema: schema(), steps, ...overrides };
}

afterEach(() => {
  vi.restoreAllMocks();
});

// The runner takes its engine as an argument. These tests use core 1.x's;
// @squaredr/fieldcraft runs every registered scenario on the 2.0 engines.
const runOnCore = (s: Scenario) => runScenario(s, createEngine);

describe("the engine factory", () => {
  it("runs the scenario on the engine it is given", () => {
    const made: string[] = [];
    const run = runScenario(
      scenario([{ do: "setValue", field: "name", value: "Ada" }]),
      (sc, o) => {
        made.push(sc.id);
        return createEngine(sc, o);
      },
    );

    expect(made).toHaveLength(1);
    expect(run.passed).toBe(true);
  });
});

describe("runScenario", () => {
  it("passes a scenario whose every expectation holds", () => {
    const run = runOnCore(
      scenario([
        { do: "setValue", field: "name", value: "Ada" },
        { do: "nextQuestion", expect: { returns: true, state: { currentQuestionId: "tier" } } },
      ]),
    );

    expect(run.passed).toBe(true);
    expect(run.error).toBeUndefined();
    expect(run.steps.map((s) => s.passed)).toEqual([true, true]);
  });

  it("records a failed check with its label, expected and actual values", () => {
    const run = runOnCore(
      scenario([
        { do: "setValue", field: "name", value: "Ada" },
        { do: "nextQuestion", expect: { state: { currentQuestionId: "city" } } },
      ]),
    );

    expect(run.passed).toBe(false);
    const failed = run.steps[1].checks.find((c) => !c.passed);
    expect(failed).toEqual({
      label: "state.currentQuestionId",
      passed: false,
      expected: "city",
      actual: "tier",
    });
  });

  it("checks the boolean a navigation action returns", () => {
    // `name` is required and empty, so the engine refuses to advance.
    const run = runOnCore(scenario([{ do: "nextQuestion", expect: { returns: true } }]));

    expect(run.steps[0].returned).toBe(false);
    expect(run.steps[0].checks[0]).toMatchObject({ label: "returns", passed: false });
  });

  it("matches objects as subsets, so unlisted keys are ignored", () => {
    const run = runOnCore(
      scenario([
        {
          do: "setValue",
          field: "name",
          value: "Ada",
          expect: { state: { values: { name: "Ada" } } },
        },
      ]),
    );

    expect(run.passed).toBe(true);
  });

  it("matches arrays exactly, including order and length", () => {
    const stepped = { schema: schema("stepped") };
    const extra = runOnCore(
      scenario(
        [
          { do: "setValue", field: "name", value: "Ada" },
          { do: "nextSection", expect: { state: { visitedSectionIds: ["s1"] } } },
        ],
        stepped,
      ),
    );
    const reordered = runOnCore(
      scenario(
        [
          { do: "setValue", field: "name", value: "Ada" },
          { do: "nextSection", expect: { state: { visitedSectionIds: ["s2", "s1"] } } },
        ],
        stepped,
      ),
    );
    const exact = runOnCore(
      scenario(
        [
          { do: "setValue", field: "name", value: "Ada" },
          { do: "nextSection", expect: { state: { visitedSectionIds: ["s1", "s2"] } } },
        ],
        stepped,
      ),
    );

    expect(extra.passed).toBe(false);
    expect(reordered.passed).toBe(false);
    expect(exact.passed).toBe(true);
  });

  it("passes a step with no expectation and still records the state after it", () => {
    const run = runOnCore(scenario([{ do: "setValue", field: "name", value: "Ada" }]));

    expect(run.steps[0].passed).toBe(true);
    expect(run.steps[0].checks).toEqual([]);
    expect(run.steps[0].state.values.name).toBe("Ada");
  });

  it("keeps running after a failed step so every step is reported", () => {
    const run = runOnCore(
      scenario([
        { do: "nextQuestion", expect: { returns: true } }, // fails: name is required
        { do: "setValue", field: "name", value: "Ada" },
        { do: "nextQuestion", expect: { returns: true } },
      ]),
    );

    expect(run.steps).toHaveLength(3);
    expect(run.steps.map((s) => s.passed)).toEqual([false, true, true]);
  });

  it("reports an invalid schema as a run error instead of throwing", () => {
    const broken = { ...schema(), sections: [] } as FormEngineSchema;

    const run = runOnCore(scenario([{ do: "nextQuestion" }], { schema: broken }));

    expect(run.passed).toBe(false);
    expect(run.error).toMatch(/schema/i);
    expect(run.steps).toEqual([]);
  });

  it("fails an unknown action without throwing", () => {
    const run = runOnCore(scenario([{ do: "teleport" } as never]));

    expect(run.passed).toBe(false);
    expect(run.steps[0].error).toMatch(/unknown action/i);
  });

  it("fails setValue on a field the schema does not have, catching scenario typos", () => {
    const run = runOnCore(scenario([{ do: "setValue", field: "nmae", value: "Ada" }]));

    expect(run.passed).toBe(false);
    expect(run.steps[0].error).toMatch(/nmae/);
  });

  it("checks errorsOn and noErrorsOn", () => {
    const run = runOnCore(
      scenario([
        { do: "nextQuestion", expect: { errorsOn: ["name"], noErrorsOn: ["tier"] } },
        { do: "setValue", field: "name", value: "Ada", expect: { noErrorsOn: ["name"] } },
        { do: "nextQuestion", expect: { errorsOn: ["tier"] } }, // wrong on purpose
      ]),
    );

    expect(run.steps.map((s) => s.passed)).toEqual([true, true, false]);
    expect(run.steps[2].checks[0]).toMatchObject({ label: "errorsOn.tier", passed: false });
  });

  it("supports every navigation action", () => {
    const run = runOnCore(
      scenario(
        [
          { do: "setValue", field: "name", value: "Ada" },
          { do: "nextSection", expect: { returns: true, state: { currentSectionId: "s2" } } },
          { do: "prevSection", expect: { returns: true, state: { currentSectionId: "s1" } } },
          { do: "jumpTo", section: "s3", expect: { state: { currentSectionId: "s3" } } },
        ],
        { schema: schema("stepped") },
      ),
    );
    const conversational = runOnCore(
      scenario([
        { do: "setValue", field: "name", value: "Ada" },
        { do: "nextQuestion", expect: { returns: true } },
        { do: "prevQuestion", expect: { returns: true, state: { currentQuestionId: "name" } } },
      ]),
    );

    expect(run.passed).toBe(true);
    expect(conversational.passed).toBe(true);
  });

  it("is deterministic: the same scenario produces identical results", () => {
    const s = scenario([
      { do: "nextQuestion", expect: { returns: true } },
      { do: "setValue", field: "name", value: "Ada" },
      { do: "nextQuestion", expect: { state: { currentQuestionId: "tier" } } },
    ]);

    expect(runOnCore(s)).toEqual(runOnCore(s));
  });

  it("never touches the network, even with the telemetry env var unset", () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(null));
    const saved = process.env.FIELDCRAFT_TELEMETRY_ENABLED;
    delete process.env.FIELDCRAFT_TELEMETRY_ENABLED;
    try {
      runOnCore(scenario([{ do: "setValue", field: "name", value: "Ada" }], { id: "no-network" }));
    } finally {
      process.env.FIELDCRAFT_TELEMETRY_ENABLED = saved;
    }

    expect(fetchSpy).not.toHaveBeenCalled();
  });
});

describe("applyStep", () => {
  it("drives an engine created elsewhere, which is how the Lab uses it", () => {
    const engine = createEngine(schema(), { telemetry: false });

    applyStep(engine, { do: "setValue", field: "name", value: "Ada" });
    const result = applyStep(engine, {
      do: "nextQuestion",
      expect: { returns: true, state: { currentQuestionId: "tier" } },
    });

    expect(result.passed).toBe(true);
    expect(engine.getState().currentQuestionId).toBe("tier");
  });
});

describe("draft steps (asynchronous)", () => {
  const store = new Map<string, string>();
  const withStorage = () =>
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      value: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => store.set(k, v),
        removeItem: (k: string) => store.delete(k),
      },
    });
  afterEach(() => {
    store.clear();
    delete (globalThis as { localStorage?: Storage }).localStorage;
  });

  it("saves, starts over and resumes, restoring the answers", async () => {
    withStorage();
    const run = await runScenarioAsync(
      scenario([
        { do: "setValue", field: "name", value: "Ada" },
        { do: "saveDraft" },
        {
          do: "resumeDraft",
          expect: { returns: true, state: { values: { name: "Ada" } } },
        },
      ]),
      createEngine,
    );

    expect(run.error).toBeUndefined();
    expect(run.passed).toBe(true);
  });

  it("applies steps synchronously when none is a draft step", () => {
    const engine = createEngine(scenario([]).schema, { telemetry: false });
    let results: unknown[] | undefined;

    applySteps(engine, [{ do: "setValue", field: "name", value: "Ada" }], (r) => (results = r));

    expect(results).toHaveLength(1);
  });

  it("the synchronous runner names the asynchronous one when it meets a draft step", () => {
    const run = runOnCore(scenario([{ do: "saveDraft" }]));

    expect(run.passed).toBe(false);
    expect(run.steps[0].error).toMatch(/runScenarioAsync/);
  });

  it("applyStep refuses a draft step instead of half-running it", () => {
    const engine = createEngine(scenario([]).schema, { telemetry: false });

    expect(applyStep(engine, { do: "resumeDraft" }).error).toMatch(/asynchronous/);
  });
});
