import type { DraftAdapter, DraftData } from "../types/adapters";

/**
 * Configuration for the draft manager factory.
 *
 * @property schemaId - Unique identifier for the form schema (used as part of the storage key)
 * @property sessionToken - Per-user/session token to isolate drafts between users
 * @property storage - Where to persist drafts: `"local"` (localStorage only),
 *   `"server"` (via DraftAdapter only), or `"both"` (localStorage + server)
 * @property ttlHours - How long a draft remains valid before automatic expiry
 * @property draftAdapter - Optional server-side adapter for remote draft storage.
 *   Required when `storage` is `"server"` or `"both"`.
 */
export type DraftManagerConfig = {
  schemaId: string;
  sessionToken: string;
  storage: "local" | "server" | "both";
  ttlHours: number;
  draftAdapter?: DraftAdapter;
  /** Auto-save interval in milliseconds. When set, `startAutoSave` will save at this interval. @since 1.4.0 */
  autoSaveIntervalMs?: number;
  /** Current schema version. Stored in snapshots for migration support. @since 1.4.0 */
  schemaVersion?: string;
  /** Field ids never written to a draft (passwords, payment, signatures, captures, files). @since 2.0.0 */
  omitFieldIds?: ReadonlySet<string>;
};

/** Field types whose answers are never saved in a draft. */
const NEVER_DRAFTED = new Set(["payment", "signature", "image_capture", "file_upload"]);

/** The ids of fields whose answers must not be kept in a draft. */
export function sensitiveFieldIds(
  sections: ReadonlyArray<{ questions: ReadonlyArray<{ id: string; type: string; config?: unknown }> }>,
): Set<string> {
  const ids = new Set<string>();
  for (const section of sections) {
    for (const question of section.questions) {
      const password = (question.config as { inputType?: string } | undefined)?.inputType === "password";
      if (NEVER_DRAFTED.has(question.type) || password) {
        ids.add(question.id);
      }
    }
  }
  return ids;
}

/**
 * A point-in-time snapshot of form progress, used for saving and restoring drafts.
 */
export type DraftSnapshot = {
  values: Record<string, unknown>;
  currentSectionId: string;
  visitedSectionIds: string[];
  /** ISO 8601 timestamp of when the snapshot was saved. */
  savedAt: string;
  /** Schema version at the time the draft was saved. Used for migration detection. @since 1.4.0 */
  schemaVersion?: string;
  /** The path taken. Passed through as stored; the engine checks it on resume. @since 2.0.0 */
  footprint?: unknown;
  /** Where the respondent was on that path. Unchecked here, like `footprint`. @since 2.0.0 */
  footprintIndex?: unknown;
};

/**
 * Creates a draft manager that handles save, load, clear, and existence
 * checks for form drafts. Supports localStorage, a server-side
 * `DraftAdapter`, or both simultaneously.
 *
 * Drafts are keyed by `schemaId + sessionToken` and automatically expire
 * after `ttlHours`. Expired drafts are cleared on load.
 *
 * @param config - Draft storage configuration
 * @returns An object with `save`, `load`, `clear`, and `hasDraft` methods
 *
 * @example
 * ```ts
 * const drafts = createDraftManager({
 *   schemaId: "contact-form",
 *   sessionToken: "user-abc",
 *   storage: "local",
 *   ttlHours: 24,
 * });
 *
 * await drafts.save({ values, currentSectionId, visitedSectionIds, savedAt });
 * const draft = await drafts.load();
 * ```
 */
export function createDraftManager(config: DraftManagerConfig) {
  const localKey = `fe_draft__${config.schemaId}__${config.sessionToken}`;
  let autoSaveTimer: ReturnType<typeof setInterval> | null = null;

  async function save(snapshot: DraftSnapshot): Promise<void> {
    const now = new Date();
    const expiresAt = new Date(now.getTime() + config.ttlHours * 60 * 60 * 1000);
    const data: DraftData = {
      schemaId: config.schemaId,
      sessionToken: config.sessionToken,
      partialData: config.omitFieldIds?.size
        ? Object.fromEntries(Object.entries(snapshot.values).filter(([id]) => !config.omitFieldIds?.has(id)))
        : snapshot.values,
      currentSectionId: snapshot.currentSectionId,
      visitedSectionIds: snapshot.visitedSectionIds,
      savedAt: now.toISOString(),
      expiresAt: expiresAt.toISOString(),
      schemaVersion: config.schemaVersion,
      ...(Array.isArray(snapshot.footprint) && {
        footprint: snapshot.footprint as string[],
        footprintIndex: snapshot.footprintIndex as number,
      }),
    };

    if (config.storage === "local" || config.storage === "both") {
      saveToLocalStorage(localKey, data);
    }

    if ((config.storage === "server" || config.storage === "both") && config.draftAdapter) {
      await config.draftAdapter.save(data);
    }
  }

  async function load(
    migrations?: Record<string, (draft: DraftSnapshot) => DraftSnapshot>,
  ): Promise<DraftSnapshot | null> {
    let data: DraftData | null = null;

    // Try localStorage first
    if (config.storage === "local" || config.storage === "both") {
      data = loadFromLocalStorage(localKey);
    }

    // If not found locally, try server
    if (!data && (config.storage === "server" || config.storage === "both") && config.draftAdapter) {
      data = await config.draftAdapter.load(config.schemaId, config.sessionToken);
    }

    if (!data) return null;

    // Check TTL
    if (isExpired(data.savedAt, config.ttlHours)) {
      await clear();
      return null;
    }

    let snapshot: DraftSnapshot = {
      values: data.partialData,
      currentSectionId: data.currentSectionId ?? "",
      visitedSectionIds: data.visitedSectionIds ?? [],
      savedAt: data.savedAt,
      schemaVersion: data.schemaVersion,
      footprint: data.footprint,
      footprintIndex: data.footprintIndex,
    };

    // Schema version mismatch detection + migration
    const draftVersion = data.schemaVersion;
    if (config.schemaVersion && draftVersion && draftVersion !== config.schemaVersion) {
      if (migrations && migrations[draftVersion]) {
        try {
          snapshot = migrations[draftVersion](snapshot);
          snapshot.schemaVersion = config.schemaVersion;
        } catch (error) {
          console.error(
            `[FieldCraft] Draft migration from v${draftVersion} failed:`, error,
          );
          return null;
        }
      } else {
        // eslint-disable-next-line no-console
        console.warn(
          `[FieldCraft] Draft was saved with schema v${draftVersion} but current schema is v${config.schemaVersion}. ` +
          `Data may be stale. Provide a migration for "${draftVersion}" to auto-fix.`,
        );
      }
    }

    return snapshot;
  }

  async function clear(): Promise<void> {
    if (config.storage === "local" || config.storage === "both") {
      removeFromLocalStorage(localKey);
    }

    if ((config.storage === "server" || config.storage === "both") && config.draftAdapter) {
      await config.draftAdapter.delete(config.schemaId, config.sessionToken);
    }
  }

  function hasDraft(): boolean {
    return getDraftInfo().hasDraft;
  }

  function getDraftInfo(): { hasDraft: boolean; savedAt?: string } {
    if (config.storage === "local" || config.storage === "both") {
      const data = loadFromLocalStorage(localKey);
      if (data && !isExpired(data.savedAt, config.ttlHours)) {
        return { hasDraft: true, savedAt: data.savedAt };
      }
    }
    return { hasDraft: false };
  }

  /**
   * Starts auto-saving at the configured interval. Calls the provided `getSnapshot`
   * function on each tick to get the current form state.
   *
   * @param getSnapshot - Function that returns the current draft snapshot.
   * @since 1.4.0
   */
  /** `getSnapshot` returning null skips that save (a draft is pending). */
  function startAutoSave(getSnapshot: () => DraftSnapshot | null): void {
    if (!config.autoSaveIntervalMs || config.autoSaveIntervalMs <= 0) return;
    stopAutoSave();
    autoSaveTimer = setInterval(() => {
      const snapshot = getSnapshot();
      if (!snapshot) {
        return;
      }
      save(snapshot).catch(() => {
        // Silently ignore auto-save failures
      });
    }, config.autoSaveIntervalMs);
  }

  /**
   * Stops the auto-save interval timer.
   * @since 1.4.0
   */
  function stopAutoSave(): void {
    if (autoSaveTimer !== null) {
      clearInterval(autoSaveTimer);
      autoSaveTimer = null;
    }
  }

  return { save, load, clear, hasDraft, getDraftInfo, startAutoSave, stopAutoSave };
}

// ---- localStorage helpers ----

function saveToLocalStorage(key: string, data: DraftData): void {
  if (typeof localStorage === "undefined") return;
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch {
    // Silently fail (quota exceeded, etc.)
  }
}

function loadFromLocalStorage(key: string): DraftData | null {
  if (typeof localStorage === "undefined") return null;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as DraftData;
  } catch {
    return null;
  }
}

function removeFromLocalStorage(key: string): void {
  if (typeof localStorage === "undefined") return;
  try {
    localStorage.removeItem(key);
  } catch {
    // Silently fail
  }
}

// ---- TTL check ----

function isExpired(savedAt: string, ttlHours: number): boolean {
  const saved = new Date(savedAt).getTime();
  if (isNaN(saved)) return true;
  const now = Date.now();
  const ttlMs = ttlHours * 60 * 60 * 1000;
  return now - saved > ttlMs;
}
