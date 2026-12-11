import { describe, it, expect } from "vitest";
import { allScenarios, runScenario } from "../src";

// The Lab lists exactly these, so every one must be valid and passing — a red
// scenario in the registry means the engine regressed, not that the Lab broke.

describe("scenario registry", () => {
  it("is not empty", () => {
    expect(allScenarios.length).toBeGreaterThan(0);
  });

  it("has unique ids, since the Lab addresses scenarios by id in the URL", () => {
    const ids = allScenarios.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("uses URL-safe ids", () => {
    for (const s of allScenarios) {
      expect(s.id).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    }
  });

  it.each(allScenarios.map((s) => [s.id, s] as const))("%s passes headless", (_id, scenario) => {
    const run = runScenario(scenario);

    expect(run.error).toBeUndefined();
    expect(run.steps.filter((s) => !s.passed)).toEqual([]);
  });
});
