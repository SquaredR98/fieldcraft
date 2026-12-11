import { createEngine, PREVALIDATED, type EngineOptions, type FormEngine } from "./create-engine";
import { expand } from "../flow/expand";
import { validateContent, validateFlow } from "../flow/validate";
import type { ContentPack, FlowMap, RuntimePack } from "../flow/types";

/**
 * The lean input: a flow map, plus whatever content has loaded (none, some,
 * or all) and the host's runtime config. The flow map and content are treated
 * as untrusted, since they may arrive over the network.
 */
export type FlowInput = { flow: FlowMap; content?: ContentPack; runtime?: RuntimePack };

/** A flow map or content pack failed validation. `errors` lists every problem. */
export class FlowInputError extends Error {
  readonly errors: string[];

  constructor(errors: string[]) {
    super(`Invalid flow input:\n  ${errors.join("\n  ")}`);
    this.name = "FlowInputError";
    this.errors = errors;
  }
}

/**
 * The same engine as createEngine(schema), run from a flow map. Validation is
 * validateFlow / validateContent — structure and safety — so a form needs no
 * text to start. Text that is not loaded yet is simply empty.
 */
export function createFlowEngine(input: FlowInput, options?: EngineOptions): FormEngine {
  const checked = validateFlow(input.flow);
  if (!checked.ok) {
    throw new FlowInputError(checked.errors);
  }
  if (input.content !== undefined) {
    const content = validateContent(input.content, checked.flow);
    if (!content.ok) {
      throw new FlowInputError(content.errors);
    }
  }
  const schema = expand(checked.flow, input.content, input.runtime);
  return createEngine(schema, { ...options, [PREVALIDATED]: true } as EngineOptions);
}
