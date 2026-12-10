import type { Scenario } from "../src/types";
import { smoke } from "./smoke";
import { jumpRuleScenarios } from "./jump-rules";

/** Everything the Lab lists, in display order. */
export const allScenarios: Scenario[] = [smoke, ...jumpRuleScenarios];
