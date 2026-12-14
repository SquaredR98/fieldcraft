import type { FormEngineSchema } from "../types/schema";
import { safeAssign } from "../flow/encoding";
import type { ContentPack } from "../flow/types";

/** Content received so far. Partial by design: the lean path loads it step by step. */
export type LoadedContent = Partial<Pick<ContentPack, "root" | "sections" | "items">>;

/** Later packs add to earlier ones; an id that arrives again replaces its earlier text. */
export function mergePacks(loaded: LoadedContent, pack: ContentPack): LoadedContent {
  return {
    root: pack.root ?? loaded.root,
    sections: { ...loaded.sections, ...pack.sections },
    items: { ...loaded.items, ...pack.items },
  };
}

export function hasContentFor(loaded: LoadedContent, id: string): boolean {
  return loaded.items?.[id] !== undefined || loaded.sections?.[id] !== undefined;
}

type Loose = Record<string, unknown>;

/** settings / submitAction: merged into the engine's existing objects, keeping their identity. */
const MERGED_ROOT_KEYS = new Set(["settings", "submitAction"]);

function applyRoot(target: FormEngineSchema, fresh: FormEngineSchema): void {
  const t = target as unknown as Loose;
  for (const [key, value] of Object.entries(fresh as unknown as Loose)) {
    if (key === "sections") {
      continue;
    }
    const current = t[key];
    if (MERGED_ROOT_KEYS.has(key) && current && typeof current === "object") {
      safeAssign(current, value);
    } else {
      safeAssign(t, { [key]: value });
    }
  }
}

/**
 * Copy `fresh` (the same form, rebuilt with more content) into `target`, the
 * schema object the engine is running on. Section and question objects keep
 * their identity, so every reference the engine holds sees the new text.
 * The logic in `fresh` is identical — only text has been added.
 */
export function applyInPlace(target: FormEngineSchema, fresh: FormEngineSchema): void {
  applyRoot(target, fresh);
  fresh.sections.forEach((freshSection, i) => {
    const section = target.sections[i];
    const { questions, ...rest } = freshSection;
    safeAssign(section, rest);
    questions.forEach((question, j) => safeAssign(section.questions[j], question));
  });
}
