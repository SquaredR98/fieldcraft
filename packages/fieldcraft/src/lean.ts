// @squaredr/fieldcraft/lean — run a form from a flow map in the browser.
// Nothing for authoring: no compiler and no authoring-schema validator, so
// zod never reaches the bundle. Flow maps are compiled (and validated) where
// forms are written; here they are checked as untrusted input instead.

export { createFlowEngine, FlowInputError } from "./engine/create-flow-engine";
export type {
  FlowInput,
  FlowEngineOptions,
  LeanEngine,
  ContentListener,
} from "./engine/create-flow-engine";
export { ContentLoadError } from "./engine/content-loader";
export type {
  ContentLoader,
  ContentState,
  ContentStatus,
  LoaderOptions,
} from "./engine/content-loader";
export type { EngineOptions, FormEngine, ValidationResult } from "./engine/build-engine";
export { validateFlow, validateContent, LIMITS } from "./flow/validate";
export type { FlowValidation, ContentValidation } from "./flow/validate";
export { decode, expand } from "./flow/expand";
export { firstStepContent } from "./flow/steps";
export * from "./flow/codes";
export type * from "./flow/types";

// The authoring types, for reading what decode and expand return.
export type * from "./types/schema";
export type * from "./types/conditions";
export type * from "./types/question-types";
export type * from "./types/state";
