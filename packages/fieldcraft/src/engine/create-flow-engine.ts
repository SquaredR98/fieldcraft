import { buildEngine, type EngineOptions, type FormEngine } from "./build-engine";
import { ContentController, type ContentState, type LoaderOptions } from "./content-loader";
import { applyInPlace, hasContentFor, mergePacks, type LoadedContent } from "./content-merge";
import { nextCandidates } from "./next-candidates";
import { expand } from "../flow/expand";
import { validateContent, validateFlow } from "../flow/validate";
import type { ContentPack, FlowMap, RuntimePack } from "../flow/types";

export type FlowInput = { flow: FlowMap; content?: ContentPack; runtime?: RuntimePack };

export type FlowEngineOptions = EngineOptions & LoaderOptions;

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
   * mode, section ids in stepped mode, none in classic), so their content
   * can be fetched early.
   */
  getNextCandidates(): string[];
  /** Whether the current step's text is ready, loading, or failed to load. */
  getContentState(): ContentState;
  /** Called when getContentState() changes. Returns unsubscribe. */
  onContentStateChange(listener: () => void): () => void;
  /** Try again for every id that failed to load. */
  retryContent(): void;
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

/** addContent / hasContent / onContentChange over a running engine. */
function contentMethods(engine: FormEngine, flow: FlowMap, input: FlowInput) {
  let loaded: LoadedContent = input.content ?? {};
  const listeners = new Set<ContentListener>();
  return {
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
  };
}

/**
 * Create an engine from a flow map. Content is optional: without it the
 * engine runs with empty text, filled in by addContent or, given
 * `loadContent`, fetched step by step as the respondent moves.
 */
export function createFlowEngine(input: FlowInput, options?: FlowEngineOptions): LeanEngine {
  const checked = validateFlow(input.flow);
  if (!checked.ok) {
    throw new FlowInputError(checked.errors);
  }
  const flow = checked.flow;
  if (input.content !== undefined) {
    checkContent(input.content, flow);
  }

  const { loadContent, prefetch, retry, ...engineOptions } = options ?? {};
  const engine = buildEngine(expand(flow, input.content ?? {}, input.runtime), engineOptions);
  const withContent = Object.assign(engine, contentMethods(engine, flow, input), {
    getNextCandidates: () => nextCandidates(engine.getSchema(), engine.getState()),
  });
  const loader = new ContentController(withContent, { loadContent, prefetch, retry });

  const lean: LeanEngine = Object.assign(withContent, {
    getContentState: () => loader.state(),
    onContentStateChange: (listener: () => void) => loader.subscribe(listener),
    retryContent: () => loader.retry(),
  });
  lean.onContentChange(() => loader.refresh());
  lean.subscribe(() => loader.ensure());
  loader.ensure();
  return lean;
}
