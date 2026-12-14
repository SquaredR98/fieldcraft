import type { FormEngineSchema } from "../../../packages/fieldcraft/src/index";
import { matchSubset } from "./match";
import type {
  Check,
  Expectation,
  Scenario,
  ScenarioEngine,
  ScenarioRun,
  Step,
  StepResult,
} from "./types";

/**
 * Makes the engine a scenario runs on. The runner does not pick one: the 2.0
 * package runs every scenario on its own engines, and the Lab passes the one
 * it shows. Only the engine's public API is used, so any FieldCraft engine fits.
 */
export type EngineFactory = (
  schema: FormEngineSchema,
  options: { telemetry: false; initialValues?: Record<string, unknown> },
) => ScenarioEngine;

/** Draft steps wait on storage, so only the asynchronous runner can apply them. */
export const isAsyncStep = (step: Step) => step.do === "saveDraft" || step.do === "resumeDraft";

async function performAsync(engine: ScenarioEngine, step: Step): Promise<boolean | undefined> {
  if (step.do === "saveDraft") {
    await engine.saveDraft();
    return undefined;
  }
  if (step.do === "resumeDraft") {
    engine.resetForm();
    return engine.loadDraft();
  }
  return perform(engine, step);
}

function perform(engine: ScenarioEngine, step: Step): boolean | undefined {
  switch (step.do) {
    case "setValue":
      if (!engine.getQuestionById(step.field)) {
        throw new Error(`setValue: field "${step.field}" is not in the schema`);
      }
      engine.setValue(step.field, step.value);
      return undefined;
    case "nextQuestion":
      return engine.nextQuestion();
    case "prevQuestion":
      return engine.prevQuestion();
    case "nextSection":
      return engine.nextSection();
    case "prevSection":
      return engine.prevSection();
    case "jumpTo":
      engine.jumpTo(step.section);
      return undefined;
    case "goToStep": {
      // 2.0 only. The runner is typed against 1.x, which has no goToStep.
      const go = (engine as Partial<{ goToStep(id: string): boolean }>).goToStep;
      if (!go) {
        throw new Error("goToStep needs the 2.0 engine");
      }
      return go.call(engine, step.step);
    }
    case "saveDraft":
    case "resumeDraft":
      throw new Error(`"${step.do}" is asynchronous: use applyStepAsync or runScenarioAsync`);
    default:
      throw new Error(`Unknown action "${(step as { do: unknown }).do}"`);
  }
}

function check(
  expectation: Expectation,
  returned: boolean | undefined,
  engine: ScenarioEngine,
): Check[] {
  const state = engine.getState();
  const checks: Check[] = [];

  if (expectation.returns !== undefined) {
    checks.push({
      label: "returns",
      passed: returned === expectation.returns,
      expected: expectation.returns,
      actual: returned,
    });
  }
  if (expectation.state) {
    checks.push(...matchSubset(expectation.state, state, "state"));
  }
  for (const field of expectation.errorsOn ?? []) {
    const count = state.errors[field]?.length ?? 0;
    checks.push({
      label: `errorsOn.${field}`,
      passed: count > 0,
      expected: "≥1 error",
      actual: count,
    });
  }
  for (const field of expectation.noErrorsOn ?? []) {
    const count = state.errors[field]?.length ?? 0;
    checks.push({
      label: `noErrorsOn.${field}`,
      passed: count === 0,
      expected: "0 errors",
      actual: count,
    });
  }
  return checks;
}

function failed(step: Step, err: unknown, engine: ScenarioEngine): StepResult {
  return {
    step,
    passed: false,
    checks: [],
    error: err instanceof Error ? err.message : String(err),
    state: engine.getState(),
  };
}

function settle(step: Step, returned: boolean | undefined, engine: ScenarioEngine): StepResult {
  const checks = step.expect ? check(step.expect, returned, engine) : [];
  return {
    step,
    passed: checks.every((c) => c.passed),
    ...(returned !== undefined && { returned }),
    checks,
    state: engine.getState(),
  };
}

/** Apply one step to an existing engine and check its expectation. Never throws. */
export function applyStep(engine: ScenarioEngine, step: Step): StepResult {
  try {
    return settle(step, perform(engine, step), engine);
  } catch (err) {
    return failed(step, err, engine);
  }
}

/** applyStep for any step, draft steps included. Never rejects. */
export async function applyStepAsync(engine: ScenarioEngine, step: Step): Promise<StepResult> {
  try {
    return settle(step, await performAsync(engine, step), engine);
  } catch (err) {
    return failed(step, err, engine);
  }
}

/**
 * Apply steps in order, then call `done` with the results. Steps run
 * synchronously until a draft step, which is awaited; with no draft steps,
 * `done` is called before this returns.
 */
export function applySteps(
  engine: ScenarioEngine,
  steps: Step[],
  done: (results: StepResult[]) => void,
): void {
  const results: StepResult[] = [];
  const from = (start: number): void => {
    for (let i = start; i < steps.length; i++) {
      if (isAsyncStep(steps[i])) {
        void applyStepAsync(engine, steps[i]).then((result) => {
          results.push(result);
          from(i + 1);
        });
        return;
      }
      results.push(applyStep(engine, steps[i]));
    }
    done(results);
  };
  from(0);
}

function start(scenario: Scenario, createEngine: EngineFactory): ScenarioEngine | ScenarioRun {
  try {
    return createEngine(scenario.schema, {
      telemetry: false,
      initialValues: scenario.initialValues,
    });
  } catch (err) {
    return {
      scenarioId: scenario.id,
      passed: false,
      error: err instanceof Error ? err.message : String(err),
      steps: [],
    };
  }
}

const isRun = (value: ScenarioEngine | ScenarioRun): value is ScenarioRun => "scenarioId" in value;

/** Run a whole scenario on a fresh engine. Telemetry is always off. Never throws. */
export function runScenario(scenario: Scenario, createEngine: EngineFactory): ScenarioRun {
  const engine = start(scenario, createEngine);
  if (isRun(engine)) {
    return engine;
  }
  const steps = scenario.steps.map((step) => applyStep(engine, step));
  engine.destroy();
  return { scenarioId: scenario.id, passed: steps.every((s) => s.passed), steps };
}

/** runScenario for any scenario, draft steps included. Never rejects. */
export async function runScenarioAsync(
  scenario: Scenario,
  createEngine: EngineFactory,
): Promise<ScenarioRun> {
  const engine = start(scenario, createEngine);
  if (isRun(engine)) {
    return engine;
  }
  const steps: StepResult[] = [];
  for (const step of scenario.steps) {
    steps.push(await applyStepAsync(engine, step));
  }
  // A scenario leaves no drafts behind in storage.
  await engine.clearDraft();
  engine.destroy();
  return { scenarioId: scenario.id, passed: steps.every((s) => s.passed), steps };
}
