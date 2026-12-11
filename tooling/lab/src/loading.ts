import {
  compile,
  createFlowEngine,
  type ContentPack,
  type FormEngineSchema,
  type LeanEngine,
} from "@squaredr/fieldcraft";

export type Network = "instant" | "fast" | "slow" | "offline";

export const NETWORKS: Record<Network, { label: string; latencyMs: number }> = {
  instant: { label: "Instant", latencyMs: 0 },
  fast: { label: "Fast · 150 ms", latencyMs: 150 },
  slow: { label: "Slow · 800 ms", latencyMs: 800 },
  offline: { label: "Offline", latencyMs: 300 },
};

export type RequestEntry = {
  n: number;
  ids: string[];
  startedAt: number;
  endedAt?: number;
  /** Raw JSON size of the response. */
  bytes?: number;
  outcome: "pending" | "ok" | "failed";
};

export type ItemState = "loaded" | "loading" | "failed" | "none";

export type MapItem = {
  id: string;
  state: ItemState;
  /** Part of the step on screen. */
  current: boolean;
  /** Part of a step the current one can lead to. */
  candidate: boolean;
};

export type MapSection = MapItem & { items: MapItem[] };

export type Totals = {
  loadedIds: number;
  totalIds: number;
  loadedBytes: number;
  totalBytes: number;
};

export type LoadRun = {
  engine: LeanEngine;
  requests(): RequestEntry[];
  contentMap(): MapSection[];
  totals(): Totals;
  /** Called on every change: requests, content, engine state. */
  subscribe(listener: () => void): () => void;
  /** Changes whenever anything above does, for useSyncExternalStore. */
  version(): number;
  dispose(): void;
};

export type LoadRunOptions = {
  network: Network;
  initialValues?: Record<string, unknown>;
  /** Simulated latency. Injected so tests never wait on a real clock. */
  wait?: (ms: number) => Promise<void>;
  now?: () => number;
  retryDelayMs?: number;
};

const sizeOf = (value: unknown) => new TextEncoder().encode(JSON.stringify(value)).length;
const realWait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Only the requested ids, plus the root: what a per-step endpoint would return. */
function pick(content: ContentPack, ids: string[]): ContentPack {
  const from = <T>(all: Record<string, T>) =>
    Object.fromEntries(ids.filter((id) => id in all).map((id) => [id, all[id]]));
  return { ...content, sections: from(content.sections), items: from(content.items) };
}

/** The content ids a step shows: a question and its section, or a whole section. */
function stepIds(schema: FormEngineSchema, stepId: string): string[] {
  if (schema.settings?.displayMode === "conversational") {
    const section = schema.sections.find((s) => s.questions.some((q) => q.id === stepId));
    return section ? [section.id, stepId] : [];
  }
  const section = schema.sections.find((s) => s.id === stepId);
  return section ? [section.id, ...section.questions.map((q) => q.id)] : [];
}

function currentIds(engine: LeanEngine): Set<string> {
  const schema = engine.getSchema();
  const state = engine.getState();
  if (schema.settings?.displayMode === "classic") {
    return new Set(schema.sections.flatMap((s) => [s.id, ...s.questions.map((q) => q.id)]));
  }
  const conversational = schema.settings?.displayMode === "conversational";
  return new Set(
    stepIds(schema, conversational ? state.currentQuestionId : state.currentSectionId),
  );
}

type Marks = {
  current: Set<string>;
  candidate: Set<string>;
  pending: Set<string>;
  failed: Set<string>;
};

function marksOf(engine: LeanEngine, log: RequestEntry[]): Marks {
  const schema = engine.getSchema();
  const idsOf = (outcome: RequestEntry["outcome"]) =>
    new Set(log.filter((r) => r.outcome === outcome).flatMap((r) => r.ids));
  return {
    current: currentIds(engine),
    candidate: new Set(engine.getNextCandidates().flatMap((step) => stepIds(schema, step))),
    pending: idsOf("pending"),
    failed: idsOf("failed"),
  };
}

function itemOf(engine: LeanEngine, marks: Marks, id: string): MapItem {
  let state: ItemState = "none";
  if (engine.hasContent(id)) {
    state = "loaded";
  } else if (marks.pending.has(id)) {
    state = "loading";
  } else if (marks.failed.has(id)) {
    state = "failed";
  }
  return { id, state, current: marks.current.has(id), candidate: marks.candidate.has(id) };
}

function mapOf(engine: LeanEngine, log: RequestEntry[]): MapSection[] {
  const marks = marksOf(engine, log);
  return engine.getSchema().sections.map((section) => ({
    ...itemOf(engine, marks, section.id),
    items: section.questions.map((q) => itemOf(engine, marks, q.id)),
  }));
}

type SimNet = { content: ContentPack; log: RequestEntry[]; clock: () => number };

/** The loader a per-step endpoint would be, over the chosen network. Logs every request. */
function simulatedLoader(net: SimNet, options: LoadRunOptions, changed: () => void) {
  const wait = options.wait ?? realWait;
  return async (ids: string[]) => {
    const entry: RequestEntry = {
      n: net.log.length + 1,
      ids,
      startedAt: net.clock(),
      outcome: "pending",
    };
    net.log.push(entry);
    changed();
    await wait(NETWORKS[options.network].latencyMs);
    entry.endedAt = net.clock();
    if (options.network === "offline") {
      entry.outcome = "failed";
      changed();
      throw new Error("Offline (simulated)");
    }
    const pack = pick(net.content, ids);
    Object.assign(entry, { outcome: "ok", bytes: sizeOf(pack) });
    return pack;
  };
}

function totalsOf(engine: LeanEngine, net: SimNet): Totals {
  const all = mapOf(engine, net.log).flatMap((s) => [s, ...s.items]);
  return {
    loadedIds: all.filter((i) => i.state === "loaded").length,
    totalIds: all.length,
    loadedBytes: net.log.reduce((sum, r) => sum + (r.bytes ?? 0), 0),
    totalBytes: sizeOf(net.content),
  };
}

/** A lean engine over a simulated network, with a log of every request it makes. */
export function createLoadRun(schema: FormEngineSchema, options: LoadRunOptions): LoadRun {
  const { flow, content } = compile(schema);
  const now = options.now ?? (() => performance.now());
  const start = now();
  const net: SimNet = { content, log: [], clock: () => now() - start };
  const listeners = new Set<() => void>();
  let version = 0;
  let disposed = false;

  const changed = () => {
    if (disposed) {
      return;
    }
    version += 1;
    listeners.forEach((listener) => listener());
  };

  const engine = createFlowEngine(
    { flow },
    {
      telemetry: false,
      initialValues: options.initialValues,
      loadContent: simulatedLoader(net, options, changed),
      retry: { delayMs: options.retryDelayMs ?? 400 },
    },
  );
  engine.subscribe(changed);
  engine.onContentChange(changed);
  engine.onContentStateChange(changed);

  return {
    engine,
    requests: () => [...net.log],
    contentMap: () => mapOf(engine, net.log),
    totals: () => totalsOf(engine, net),
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    version: () => version,
    dispose: () => {
      disposed = true;
      listeners.clear();
    },
  };
}
