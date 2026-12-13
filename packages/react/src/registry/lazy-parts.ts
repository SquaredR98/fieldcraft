import { useCallback, useEffect, useState } from "react";

// Pieces of the renderer only some forms use load like the fields do, in the
// same wave (owner, 2026-12-13): a card form never downloads the stepper.

const loaders = {
  conversational: () =>
    import("../components/conversational/ConversationalRenderer").then((m) => m.ConversationalRenderer),
  stepper: () => import("../components/StepperFrame").then((m) => m.StepperFrame),
  split: () => import("../components/SplitFrame").then((m) => m.SplitFrame),
  chapters: () => import("../components/ChapterHeader").then((m) => m.ChapterHeader),
  review: () => import("../components/ReviewStep").then((m) => m.ReviewStep),
  skeleton: () => import("../components/SkeletonShapes"),
};

export type PartName = keyof typeof loaders;
type Part<K extends PartName> = Awaited<ReturnType<(typeof loaders)[K]>>;

const loaded = new Map<PartName, unknown>();
const pending = new Map<PartName, Promise<unknown>>();

/** A loaded part, or undefined while it is not. */
export function getPart<K extends PartName>(name: K): Part<K> | undefined {
  return loaded.get(name) as Part<K> | undefined;
}

/** Load one part; a failure is forgotten, so a retry fetches again. */
export function loadPart<K extends PartName>(name: K): Promise<Part<K>> {
  if (loaded.has(name)) return Promise.resolve(loaded.get(name) as Part<K>);
  let promise = pending.get(name);
  if (!promise) {
    promise = loaders[name]().then(
      (part) => {
        loaded.set(name, part);
        pending.delete(name);
        return part;
      },
      (error: unknown) => {
        pending.delete(name);
        throw error;
      },
    );
    pending.set(name, promise);
  }
  return promise as Promise<Part<K>>;
}

/** Load parts ahead of time: every one, or those named. */
export async function preloadParts(names: PartName[] | "all"): Promise<void> {
  await Promise.all((names === "all" ? (Object.keys(loaders) as PartName[]) : names).map(loadPart));
}

/** The named parts, loaded in one batch; `status` as for fields. */
export function useParts(names: PartName[]) {
  const missing = names.filter((name) => !loaded.has(name));
  const [, setCount] = useState(0);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const missingKey = missing.join(",");
  useEffect(() => {
    if (missingKey === "") return;
    let live = true;
    setFailed(false);
    Promise.all((missingKey.split(",") as PartName[]).map(loadPart)).then(
      () => live && setCount((n) => n + 1),
      () => live && setFailed(true),
    );
    return () => {
      live = false;
    };
  }, [missingKey, attempt]);
  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  return { status: missing.length === 0 ? "ready" : failed ? "error" : "loading", retry } as const;
}

/** One part, loading it on first use; undefined until it arrives. */
export function usePart<K extends PartName>(name: K): Part<K> | undefined {
  useParts([name]);
  return getPart(name);
}

/** Whether a part is loaded. */
export function isPartLoaded(name: PartName): boolean {
  return loaded.has(name);
}

/** For tests: forget every loaded part. */
export function __resetLoadedParts(): void {
  loaded.clear();
  pending.clear();
}
