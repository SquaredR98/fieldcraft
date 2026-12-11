import type { FormEngineSchema } from "../types/schema";
import type { ContentPack } from "../flow/types";
import { nextCandidates, sectionOf, type Position } from "./next-candidates";

/**
 * Fetches text for the given section and question ids. Granularity is the
 * caller's: one endpoint, static per-step files, or the whole pack once.
 * Returning more than was asked for is fine; returning less is retried.
 */
export type ContentLoader = (ids: string[]) => Promise<ContentPack>;

export type ContentStatus = "ready" | "loading" | "error";

/** The current step's content. A new object only when status or error changes. */
export type ContentState = { readonly status: ContentStatus; readonly error?: unknown };

export type LoaderOptions = {
  loadContent?: ContentLoader;
  /** Also fetch the steps the current one can lead to. Default true. */
  prefetch?: boolean;
  /** Extra attempts after a failure (default 2). Waits `delayMs` (500), doubling each time. */
  retry?: { attempts?: number; delayMs?: number };
};

export class ContentLoadError extends Error {
  readonly ids: string[];

  constructor(ids: string[]) {
    super(`No content returned for: ${ids.join(", ")}`);
    this.name = "ContentLoadError";
    this.ids = ids;
  }
}

/** What the loader needs from the engine. */
export type LoaderHost = {
  getSchema(): FormEngineSchema;
  getState(): Position;
  addContent(pack: ContentPack): void;
  hasContent(id: string): boolean;
};

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** The content ids a step renders. `stepId` is a question (conversational) or a section. */
function idsForStep(schema: FormEngineSchema, stepId: string): string[] {
  if (schema.settings?.displayMode === "conversational") {
    const section = sectionOf(schema, stepId);
    return section ? [section.id, stepId] : [];
  }
  const section = schema.sections.find((s) => s.id === stepId);
  return section ? [section.id, ...section.questions.map((q) => q.id)] : [];
}

function currentStep(schema: FormEngineSchema, position: Position): string {
  const mode = schema.settings?.displayMode;
  if (mode === "classic") {
    return "";
  }
  return mode === "conversational" ? position.currentQuestionId : position.currentSectionId;
}

/** Classic mode has one step: the whole form. */
function allIds(schema: FormEngineSchema): string[] {
  return schema.sections.flatMap((s) => [s.id, ...s.questions.map((q) => q.id)]);
}

export class ContentController {
  private readonly inFlight = new Set<string>();
  private readonly failed = new Map<string, unknown>();
  private readonly listeners = new Set<() => void>();
  private snapshot: ContentState = { status: "loading" };
  private lastStep: string | undefined;

  constructor(
    private readonly host: LoaderHost,
    private readonly options: LoaderOptions,
  ) {}

  state(): ContentState {
    return this.snapshot;
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /** Call on every engine change: requests what is missing, never twice. */
  ensure(): void {
    this.freshAttemptOnArrival();
    const missing = this.wanted().filter(
      (id) => !this.host.hasContent(id) && !this.inFlight.has(id) && !this.failed.has(id),
    );
    if (this.options.loadContent && missing.length > 0) {
      void this.load(missing);
    }
    this.refresh();
  }

  retry(): void {
    this.failed.clear();
    this.ensure();
  }

  refresh(): void {
    const next = this.compute();
    if (next.status === this.snapshot.status && next.error === this.snapshot.error) {
      return;
    }
    this.snapshot = next;
    this.listeners.forEach((listener) => listener());
  }

  private currentIds(): string[] {
    const schema = this.host.getSchema();
    const step = currentStep(schema, this.host.getState());
    return schema.settings?.displayMode === "classic" ? allIds(schema) : idsForStep(schema, step);
  }

  private wanted(): string[] {
    const schema = this.host.getSchema();
    const ids = this.currentIds();
    if (this.options.prefetch !== false) {
      const candidates = nextCandidates(schema, this.host.getState());
      ids.push(...candidates.flatMap((step) => idsForStep(schema, step)));
    }
    return [...new Set(ids)];
  }

  /** Reaching a step gives its failed ids one more try; typing on it does not. */
  private freshAttemptOnArrival(): void {
    const step = currentStep(this.host.getSchema(), this.host.getState());
    if (step === this.lastStep) {
      return;
    }
    this.lastStep = step;
    this.currentIds().forEach((id) => this.failed.delete(id));
  }

  private compute(): ContentState {
    const missing = this.currentIds().filter((id) => !this.host.hasContent(id));
    const failedId = missing.find((id) => this.failed.has(id));
    if (failedId !== undefined) {
      return { status: "error", error: this.failed.get(failedId) };
    }
    return { status: missing.length === 0 ? "ready" : "loading" };
  }

  private async load(ids: string[]): Promise<void> {
    const attempts = this.options.retry?.attempts ?? 2;
    const delayMs = this.options.retry?.delayMs ?? 500;
    ids.forEach((id) => this.inFlight.add(id));
    let pending = ids;
    let error: unknown;
    for (let attempt = 0; attempt <= attempts && pending.length > 0; attempt++) {
      if (attempt > 0) {
        await sleep(delayMs * 2 ** (attempt - 1));
      }
      error = await this.tryOnce(pending);
      pending = pending.filter((id) => !this.host.hasContent(id));
    }
    ids.forEach((id) => this.inFlight.delete(id));
    const reason = error ?? new ContentLoadError(pending);
    pending.forEach((id) => this.failed.set(id, reason));
    this.refresh();
  }

  /** One request. Returns the error, if any; a bad pack is rejected by addContent. */
  private async tryOnce(ids: string[]): Promise<unknown> {
    try {
      this.host.addContent(await (this.options.loadContent as ContentLoader)(ids));
      return undefined;
    } catch (caught) {
      return caught;
    }
  }
}
