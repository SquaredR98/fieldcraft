import { afterAll, beforeAll } from "vitest";
import { applyStepAsync, type Step } from "@squaredr/fieldcraft-scenarios";

// Tests that replay scenarios step by step apply each step through the
// scenario runner, so every action it knows works here too (draft steps
// included), instead of each test keeping its own copy of the switch.

type RunnerEngine = Parameters<typeof applyStepAsync>[0];

/** Apply one scenario step to a 2.0 engine; resolves to what the action returned. */
export async function applyTo(engine: unknown, step: Step): Promise<boolean | undefined> {
  const result = await applyStepAsync(engine as RunnerEngine, step);
  if (result.error) {
    throw new Error(`${step.do}: ${result.error}`);
  }
  return result.returned;
}

/** Draft steps save to localStorage, which Node does not have: an in-memory one per file. */
export function useMemoryStorage(): void {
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
    store.clear();
    delete (globalThis as { localStorage?: Storage }).localStorage;
  });
}
