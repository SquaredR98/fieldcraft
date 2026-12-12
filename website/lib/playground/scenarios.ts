import { allScenarios, type Scenario } from "@squaredr/fieldcraft-scenarios";
import { showcase } from "./showcase";

export function getPlaygroundScenarios(): Scenario[] {
  return [...showcase, ...allScenarios];
}
