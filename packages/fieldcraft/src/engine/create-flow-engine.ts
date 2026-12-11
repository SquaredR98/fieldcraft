import { buildEngine, type EngineOptions, type FormEngine } from "./build-engine";
import { applyInPlace, hasContentFor, mergePacks, type LoadedContent } from "./content-merge";
import { nextCandidates } from "./next-candidates";
import { expand } from "../flow/expand";
import { validateContent, validateFlow } from "../flow/validate";
import type { ContentPack, FlowMap, RuntimePack } from "../flow/types";

export type FlowInput = { flow: FlowMap; content?: ContentPack; runtime?: RuntimePack };

export type ContentListener = (ids: string[]) => void;

/** The engine, plus the ability to receive text while it runs. */
export type LeanEngine = FormEngine & {
  /** Merge a (partial) content pack. Validated first; on failure throws and changes nothing. */
  addContent(pack: ContentPack): void;
  /** Whether text for this question or section id has arrived. */
  hasContent(id: string): boolean;
  /** Called with the section and question ids each addContent brought in. Returns unsubscribe. */
  onContentChange(listener: ContentListener): () => void;
  /**
   * The steps the current step can lead to (question ids in conversational
   * mode, section ids otherwise), so their content can be fetched early.
   */
  getNextCandidates(): string[];
};

export class FlowInputError extends Error {
  readonly errors: string[];

  constructor(errors: string[]) {
    super(`Invalid flow input:\n  ${errors.join("\n  ")}`);
    this.name = "FlowInputError";
    this.errors = errors;
  }
}

function checkContent(pack: ContentPack, flow: FlowMap): void {
  const result = validateContent(pack, flow);
  if (!result.ok) {
    throw new FlowInputError(result.errors);
  }
}

function arrivedIds(pack: ContentPack): string[] {
  return [...Object.keys(pack.sections ?? {}), ...Object.keys(pack.items ?? {})];
}

/**
 * Create an engine from a flow map. Content is optional: without it the
 * engine runs with empty text, and addContent fills it in as it arrives.
 */
export function createFlowEngine(input: FlowInput, options?: EngineOptions): LeanEngine {
  const checked = validateFlow(input.flow);
  if (!checked.ok) {
    throw new FlowInputError(checked.errors);
  }
  const flow = checked.flow;
  if (input.content !== undefined) {
    checkContent(input.content, flow);
  }

  let loaded: LoadedContent = input.content ?? {};
  const listeners = new Set<ContentListener>();
  const engine = buildEngine(expand(flow, loaded, input.runtime), options);

  return Object.assign(engine, {
    addContent(pack: ContentPack): void {
      checkContent(pack, flow);
      loaded = mergePacks(loaded, pack);
      applyInPlace(engine.getSchema(), expand(flow, loaded, input.runtime));
      const ids = arrivedIds(pack);
      listeners.forEach((listener) => listener(ids));
    },
    hasContent(id: string): boolean {
      return hasContentFor(loaded, id);
    },
    onContentChange(listener: ContentListener): () => void {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getNextCandidates(): string[] {
      return nextCandidates(engine.getSchema(), engine.getState());
    },
  });
}
