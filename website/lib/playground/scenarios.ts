import { allScenarios, type Scenario } from "@squaredr/fieldcraft-scenarios";
import { showcase } from "./showcase";

export function getPlaygroundScenarios(): Scenario[] {
  return [...showcase, ...allScenarios];
}

export function getPlaygroundScenario(id: string): Scenario | undefined {
  return getPlaygroundScenarios().find((s) => s.id === id);
}
