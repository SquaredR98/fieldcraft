import { describe, it, expect } from "vitest";
import type { Scenario } from "@squaredr/fieldcraft-scenarios";
import { resolveSelection, toSearch } from "./url-state";

const make = (id: string, steps: number): Scenario => ({
  id,
  title: id,
  schema: {} as Scenario["schema"],
  steps: Array.from({ length: steps }, () => ({ do: "nextQuestion" as const })),
});

const scenarios = [make("first", 3), make("second", 5)];

describe("resolveSelection", () => {
  it("reads the scenario and step from the query string", () => {
    const s = resolveSelection(scenarios, "?scenario=second&step=2");

    expect(s.scenario.id).toBe("second");
    expect(s.step).toBe(2);
  });

  it("defaults to the first scenario at step 0 for an empty query", () => {
    const s = resolveSelection(scenarios, "");

    expect(s.scenario.id).toBe("first");
    expect(s.step).toBe(0);
  });

  it("falls back to the first scenario, at step 0, for an unknown id", () => {
    const s = resolveSelection(scenarios, "?scenario=nope&step=2");

    expect(s.scenario.id).toBe("first");
    expect(s.step).toBe(0);
  });

  it.each(["abc", "-2", "1.5", "", "Infinity", "0x2"])("treats step=%s as 0", (raw) => {
    expect(resolveSelection(scenarios, `?scenario=second&step=${raw}`).step).toBe(0);
  });

  it("clamps a step past the end to the scenario's step count", () => {
    expect(resolveSelection(scenarios, "?scenario=first&step=99").step).toBe(3);
  });

  it("ignores unrelated parameters", () => {
    const s = resolveSelection(scenarios, "?utm=x&scenario=second&step=1&debug=1");

    expect(s.scenario.id).toBe("second");
    expect(s.step).toBe(1);
  });
});

describe("toSearch", () => {
  it("round-trips through resolveSelection", () => {
    const search = toSearch({ scenarioId: "second", step: 4 });
    const s = resolveSelection(scenarios, search);

    expect(s.scenario.id).toBe("second");
    expect(s.step).toBe(4);
  });

  it("encodes characters that would otherwise break the query string", () => {
    const odd = [make("a&b=c", 1)];
    const s = resolveSelection(odd, toSearch({ scenarioId: "a&b=c", step: 1 }));

    expect(s.scenario.id).toBe("a&b=c");
    expect(s.step).toBe(1);
  });
});
