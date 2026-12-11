import type { Scenario } from "@squaredr/fieldcraft-scenarios";

export type Selection = { scenario: Scenario; step: number };

/**
 * The URL is `?scenario=<id>&step=<n>`, where `step` is how many steps have
 * been applied (0 = the scenario's starting state). The query string is
 * untrusted: the id is only ever a lookup key, and step must be plain digits.
 */
export function resolveSelection(scenarios: Scenario[], search: string): Selection {
  const params = new URLSearchParams(search);
  const scenario = scenarios.find((s) => s.id === params.get("scenario"));
  if (!scenario) {
    return { scenario: scenarios[0], step: 0 };
  }

  const raw = params.get("step") ?? "";
  const step = /^\d+$/.test(raw) ? Number(raw) : 0;
  return { scenario, step: Math.min(step, scenario.steps.length) };
}

export function toSearch(selection: { scenarioId: string; step: number }): string {
  const params = new URLSearchParams({
    scenario: selection.scenarioId,
    step: String(selection.step),
  });
  return `?${params.toString()}`;
}
