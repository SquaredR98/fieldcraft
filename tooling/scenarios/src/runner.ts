import type { FormEngine, FormEngineSchema } from "@squaredr/fieldcraft-core";
import { matchSubset } from "./match";
import type { Check, Expectation, Scenario, ScenarioRun, Step, StepResult } from "./types";

/**
 * Makes the engine a scenario runs on. The runner does not pick one: the 2.0
 * package runs every scenario on its own engines, and the Lab passes the one
 * it shows. Only the engine's public API is used, so any FieldCraft engine fits.
 */
export type EngineFactory = (
  schema: FormEngineSchema,
  options: { telemetry: false; initialValues?: Record<string, unknown> },
) => FormEngine;

function perform(engine: FormEngine, step: Step): boolean | undefined {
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
    default:
      throw new Error(`Unknown action "${(step as { do: unknown }).do}"`);
  }
}

function check(
  expectation: Expectation,
  returned: boolean | undefined,
  engine: FormEngine,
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

/** Apply one step to an existing engine and check its expectation. Never throws. */
export function applyStep(engine: FormEngine, step: Step): StepResult {
  let returned: boolean | undefined;
  try {
    returned = perform(engine, step);
  } catch (err) {
    return {
      step,
      passed: false,
      checks: [],
      error: err instanceof Error ? err.message : String(err),
      state: engine.getState(),
    };
  }

  const checks = step.expect ? check(step.expect, returned, engine) : [];
  return {
    step,
    passed: checks.every((c) => c.passed),
    ...(returned !== undefined && { returned }),
    checks,
    state: engine.getState(),
  };
}

/** Run a whole scenario on a fresh engine. Telemetry is always off. Never throws. */
export function runScenario(scenario: Scenario, createEngine: EngineFactory): ScenarioRun {
  let engine: FormEngine;
  try {
    engine = createEngine(scenario.schema, {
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

  const steps = scenario.steps.map((step) => applyStep(engine, step));
  engine.destroy();
  return { scenarioId: scenario.id, passed: steps.every((s) => s.passed), steps };
}
