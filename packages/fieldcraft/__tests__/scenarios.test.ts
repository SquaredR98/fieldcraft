import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { allScenarios, runScenarioAsync, type EngineFactory } from "@squaredr/fieldcraft-scenarios";
import { createEngine } from "../src/engine/create-engine";
import { createFlowEngine } from "../src/engine/create-flow-engine";
import { compile } from "../src/flow";

// Every scenario the Lab lists, run headless on the 2.0 engines. A red one
// means the engine regressed. The same scenarios run on both paths: the full
// schema, and the lean engine built from a compiled flow map and content.

// The runner is typed against core 1.x's engine; 2.0's has the same public
// API plus more, so it fits through `unknown`.
const asRunnerEngine = (engine: unknown) => engine as ReturnType<EngineFactory>;

const engines: [string, EngineFactory][] = [
  ["createEngine(schema)", (schema, options) => asRunnerEngine(createEngine(schema, options))],
  [
    "createFlowEngine(compile(schema))",
    (schema, options) => asRunnerEngine(createFlowEngine(compile(schema), options)),
  ],
];

// Draft scenarios save to localStorage, which Node does not have.
const store = new Map<string, string>();
beforeAll(() => {
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => store.set(k, v),
      removeItem: (k: string) => store.delete(k),
    },
  });
});
afterAll(() => {
  delete (globalThis as { localStorage?: Storage }).localStorage;
});

describe.each(engines)("every scenario passes on %s", (_name, factory) => {
  it.each(allScenarios.map((s) => [s.id, s] as const))("%s", async (_id, scenario) => {
    const run = await runScenarioAsync(scenario, factory);

    expect(run.error).toBeUndefined();
    expect(run.steps.filter((s) => !s.passed)).toEqual([]);
  });
});
