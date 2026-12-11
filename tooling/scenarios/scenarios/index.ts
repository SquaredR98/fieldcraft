import type { Scenario } from "../src/types";
import { smoke } from "./smoke";
import { jumpRuleScenarios } from "./jump-rules";
import { footprintScenarios } from "./footprint";
import { steppedScenarios } from "./stepped";
import { deepLinkScenarios } from "./deep-link";
import { draftScenarios } from "./drafts";

/** Everything the Lab lists, in display order. */
export const allScenarios: Scenario[] = [
  smoke,
  ...jumpRuleScenarios,
  ...footprintScenarios,
  ...steppedScenarios,
  ...deepLinkScenarios,
  ...draftScenarios,
];
