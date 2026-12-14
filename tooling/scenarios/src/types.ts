import type {
  FormEngine,
  FormEngineSchema,
  FormState,
} from "../../../packages/fieldcraft/src/index";

/**
 * What the runner needs from an engine. Both the 1.x core engine and the 2.0
 * engine satisfy it, so a scenario runs on either; typing the runner by one
 * version's full engine broke as soon as the 2.0 types grew.
 */
export type ScenarioEngine = Pick<
  FormEngine,
  | "getState"
  | "destroy"
  | "setValue"
  | "saveDraft"
  | "loadDraft"
  | "clearDraft"
  | "resetForm"
  | "nextSection"
  | "prevSection"
  | "nextQuestion"
  | "prevQuestion"
  | "jumpTo"
> & {
  /** Only used to check a field exists, so only that much is promised. */
  getQuestionById(id: string): { id: string } | undefined;
};

/** Recursive partial: objects match as subsets, arrays and primitives exactly. */
export type DeepPartial<T> = T extends readonly unknown[]
  ? T
  : T extends object
    ? { [K in keyof T]?: DeepPartial<T[K]> }
    : T;

export type Expectation = {
  /** The boolean a navigation action returned. */
  returns?: boolean;
  /** Engine state after the action. */
  state?: DeepPartial<FormState>;
  /** Fields that must have at least one error. */
  errorsOn?: string[];
  /** Fields that must have no errors. */
  noErrorsOn?: string[];
};

type StepBase = { expect?: Expectation; note?: string };

export type Step = StepBase &
  (
    | { do: "setValue"; field: string; value: unknown }
    | { do: "nextQuestion" }
    | { do: "prevQuestion" }
    | { do: "nextSection" }
    | { do: "prevSection" }
    | { do: "jumpTo"; section: string }
    /** Open a link to a step (2.0): the deep-link guard decides whether it is allowed. */
    | { do: "goToStep"; step: string }
    /** Save a draft, as a respondent leaving mid-form. Asynchronous. */
    | { do: "saveDraft" }
    /** Come back: the form starts over, then resumes the saved draft. Asynchronous. */
    | { do: "resumeDraft" }
  );

export type Scenario = {
  id: string;
  title: string;
  description?: string;
  schema: FormEngineSchema;
  initialValues?: Record<string, unknown>;
  steps: Step[];
};

export type Check = {
  label: string;
  passed: boolean;
  expected: unknown;
  actual: unknown;
};

export type StepResult = {
  step: Step;
  passed: boolean;
  /** Present for navigation actions. */
  returned?: boolean;
  checks: Check[];
  /** Set when the step itself could not run. */
  error?: string;
  /** Engine state after the step. */
  state: FormState;
};

export type ScenarioRun = {
  scenarioId: string;
  passed: boolean;
  /** Set when the scenario could not start, e.g. an invalid schema. */
  error?: string;
  steps: StepResult[];
};
