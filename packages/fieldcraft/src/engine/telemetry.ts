import type { FormEngineSchema } from "../types/schema";
import type { EngineOptions } from "./create-engine";
import type { TelemetryEvent } from "../types/telemetry";

// Lives in types/ so exporting it never pulls this file — which reads
// `process` — into the public declaration build.
export type { TelemetryEvent };

// ---- Constants ----

const TELEMETRY_ENDPOINT = "https://fieldcraft.squaredr.tech/api/telemetry";
const RATE_LIMIT_MS = 24 * 60 * 60 * 1000; // 24 hours
// Set from package.json at build time. A hardcoded copy drifted twice
// (1.3.14, then 1.12.0) and made version adoption unanswerable. Unbuilt
// source reports "dev", which the endpoint rejects, so dev runs never count.
declare const __PKG_VERSION__: string | undefined;
const CORE_VERSION =
  typeof __PKG_VERSION__ === "string" ? __PKG_VERSION__ : "dev";

// Built-in field types are counted by name. A custom type's name is the
// developer's own and may say something about their product, so it is only
// counted, as "custom". Kept in step with the registry by a test.
const BUILT_IN_TYPES = new Set([
  "short_text", "long_text", "email", "phone", "phone_international", "url", "legal_name",
  "number", "slider", "rating", "nps", "likert", "opinion_scale",
  "single_select", "multi_select", "dropdown", "boolean", "country_select", "ranking",
  "date", "date_range", "time", "appointment",
  "file_upload", "signature", "image_capture",
  "address", "payment", "matrix", "repeater", "calculated", "hidden", "scoring",
  "section_header", "consent", "info_block", "page_break",
  "welcome-screen", "thank-you-screen", "rich-text", "image", "video", "divider", "spacer",
]);

// In-memory rate limit: schemaId hash → last sent timestamp
const sentEvents = new Map<string, number>();

// The first-run notice fires once per process, not once per engine.
let noticeShown = false;

/**
 * Prints what is being collected and how to turn it off, once per process.
 *
 * Telemetry being on by default is only defensible if it says so. This is
 * the whole difference between "anonymous usage data" and "it phones home
 * and nobody mentioned it" — and it costs one console line on a developer's
 * machine, where it will actually be read.
 *
 * Never fires in a browser, because telemetry does not run there.
 */
function showFirstRunNotice(): void {
  if (noticeShown) return;
  noticeShown = true;

  try {
    // eslint-disable-next-line no-console
    console.log(
      `[FieldCraft] Anonymous usage data is collected to help prioritise work: ` +
        `field types used, schema size, feature flags, and versions. ` +
        `No schema content, no field labels, no respondent answers, and ` +
        `nothing from your users' browsers.\n` +
        `Opt out: FIELDCRAFT_TELEMETRY_ENABLED=false, or ` +
        `createEngine(schema, { telemetry: false }).\n` +
        `What is sent: https://fieldcraft.squaredr.tech/docs/core-concepts/telemetry`,
    );
  } catch {
    // Swallow — console may be unavailable or patched.
  }
}

/** Resets the once-per-process notice guard. Testing only. */
export function __resetTelemetryNotice(): void {
  noticeShown = false;
}

// ---- Helpers ----

function detectRuntime(): TelemetryEvent["runtime"] {
  try {
    // Edge runtime (Cloudflare Workers, Vercel Edge, Deno Deploy)
    if (typeof globalThis !== "undefined" && typeof (globalThis as any).EdgeRuntime !== "undefined") {
      return "edge";
    }
    // Node.js
    if (typeof process !== "undefined" && process.versions?.node) {
      return "node";
    }
    // Browser
    if (typeof window !== "undefined" && typeof document !== "undefined") {
      return "browser";
    }
  } catch {
    // Swallow — some environments throw on property access
  }
  return "unknown";
}

function getNodeVersion(): string {
  try {
    if (typeof process !== "undefined" && process.versions?.node) {
      return process.versions.node;
    }
  } catch {
    // Swallow
  }
  return "unknown";
}

/*
 * Request signing.
 *
 * This is NOT security, and should not be mistaken for it. The key ships in
 * a public npm package, so anyone can read it and forge an event. What it
 * does buy: the endpoint can reject anything that did not come from this
 * code path at all — scanners, curl probes, misrouted traffic — and the
 * timestamp makes a captured request useless after a few minutes.
 *
 * Deliberately not HMAC-SHA256: that needs crypto.subtle (async, which does
 * not fit a fire-and-forget send) or node:crypto (not isomorphic), and core
 * is zero-dependency. A real HMAC would also not change the threat model,
 * because the key is public either way.
 */
const TELEMETRY_KEY = "fc_pk_2026_tel_v1";

function signPayload(body: string, timestamp: number): string {
  const input = `${TELEMETRY_KEY}.${timestamp}.${body}`;
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < input.length; i++) {
    const c = input.charCodeAt(i);
    h1 = ((h1 ^ c) * 0x01000193) | 0;
    h2 = ((h2 + c) * 0x85ebca6b) | 0;
  }
  return (
    Math.abs(h1).toString(36) + "." + Math.abs(h2).toString(36)
  );
}

/**
 * Simple non-cryptographic hash for anonymizing schema IDs.
 * We don't need crypto-grade hashing — just consistent anonymization.
 */
function hashSchemaId(id: string): string {
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    const char = id.charCodeAt(i);
    hash = ((hash << 5) - hash + char) | 0;
  }
  return "fc_" + Math.abs(hash).toString(36);
}

// ---- Public API ----

/**
 * Whether telemetry runs for this engine.
 *
 * On by default, but NEVER from a respondent's browser.
 *
 * `createEngine()` runs on every render, so a browser-enabled default would
 * fire once per visitor per page load — the rate limit is in-memory and
 * resets with the page. That is a different product from what this collects:
 * it would be respondent traffic rather than developer usage, it would put
 * the consumer (not us) in the position of controller for data they never
 * disclosed, and the volume would be orders of magnitude beyond what any of
 * these questions need answering.
 *
 * Node and edge cover what the data is actually for: which field types get
 * used, how complex schemas get, which versions are live. Those fire during
 * builds, SSR and tests — on machines belonging to the developer who chose
 * to install this.
 *
 * Precedence: explicit option → env var → runtime default.
 * An explicit `telemetry: true` still wins, so a consumer who wants browser
 * events can opt into them.
 */
export function isTelemetryEnabled(optionsTelemetry?: boolean): boolean {
  // Explicit option takes precedence, in both directions.
  if (optionsTelemetry === false) return false;
  if (optionsTelemetry === true) return true;

  try {
    if (typeof process !== "undefined" && process.env) {
      const envVal = process.env.FIELDCRAFT_TELEMETRY_ENABLED;
      // An explicit opt-out holds everywhere, including CI.
      if (envVal === "false" || envVal === "0") return false;
      if (envVal === "true" || envVal === "1") return true;
    }
  } catch {
    // Swallow — some environments throw on process access
  }

  // Default: on, except in a browser.
  return detectRuntime() !== "browser";
}

/**
 * Check whether telemetry debug mode is active.
 * When active, events are printed to console instead of sent.
 */
function isTelemetryDebug(): boolean {
  try {
    if (typeof process !== "undefined" && process.env) {
      const envVal = process.env.FIELDCRAFT_TELEMETRY_DEBUG;
      return envVal === "true" || envVal === "1";
    }
  } catch {
    // Swallow
  }
  return false;
}

/**
 * Collect telemetry data from a schema and engine options.
 * No PII, no field values, no schema content — only structural metadata.
 */
export function collectTelemetryData(
  schema: FormEngineSchema,
  options?: EngineOptions,
  schemaValid = true,
): TelemetryEvent {
  const allQuestions = schema.sections.flatMap((s) => s.questions);

  // Count field types
  const fieldTypes: Record<string, number> = {};
  for (const q of allQuestions) {
    const type = BUILT_IN_TYPES.has(q.type) ? q.type : "custom";
    fieldTypes[type] = (fieldTypes[type] || 0) + 1;
  }

  // Detect feature usage
  const usesConditions = allQuestions.some((q) => q.showIf != null) ||
    schema.sections.some((s) => s.showIf != null);
  const usesComputed = allQuestions.some((q) => q.type === "calculated");
  // Drafts are on unless disabled, so "available" is near-universal. Count a
  // deliberate choice: an explicit opt-in, auto-save, or a draft adapter.
  const allowDraftSave = schema.settings?.allowDraftSave;
  const usesDrafts =
    allowDraftSave !== false &&
    (allowDraftSave === true ||
      (options?.autoSaveIntervalMs ?? 0) > 0 ||
      options?.draftAdapter != null);
  const usesScoring = allQuestions.some((q) => q.type === "scoring" || (q as unknown as { score?: unknown }).score != null);
  const usesAdapters = options?.adapters != null;
  const usesPrefill = schema.settings?.prefill != null || options?.prefillValues != null;

  return {
    schemaId: hashSchemaId(schema.id),
    fieldCount: allQuestions.length,
    sectionCount: schema.sections.length,
    fieldTypes,
    usesConditions,
    usesComputed,
    usesDrafts,
    usesScoring,
    usesAdapters,
    usesPrefill,
    coreVersion: CORE_VERSION,
    nodeVersion: getNodeVersion(),
    runtime: detectRuntime(),
    schemaValid,
    timestamp: new Date().toISOString(),
  };
}

/**
 * Send a telemetry event. Non-blocking, fire-and-forget.
 * Rate-limited to 1 event per schema ID per 24 hours.
 * In debug mode, prints to console instead of sending.
 * Never throws.
 */
export function sendTelemetryEvent(event: TelemetryEvent): void {
  try {
    // Rate limit: skip if we sent for this schemaId within 24h
    const lastSent = sentEvents.get(event.schemaId);
    if (lastSent && Date.now() - lastSent < RATE_LIMIT_MS) {
      return;
    }

    // Before the first send, not before every one.
    showFirstRunNotice();

    // Debug mode: print instead of send
    if (isTelemetryDebug()) {
      console.log("[FieldCraft Telemetry — Debug Mode]", JSON.stringify(event, null, 2));
      sentEvents.set(event.schemaId, Date.now());
      return;
    }

    // Fire-and-forget POST
    sentEvents.set(event.schemaId, Date.now());

    // Use globalThis.fetch for cross-environment compatibility
    const fetchFn = typeof globalThis !== "undefined" && typeof globalThis.fetch === "function"
      ? globalThis.fetch
      : typeof fetch === "function"
        ? fetch
        : null;

    if (!fetchFn) return;

    const timestamp = Date.now();
    const body = JSON.stringify(event);

    fetchFn(TELEMETRY_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-fc-timestamp": String(timestamp),
        "x-fc-signature": signPayload(body, timestamp),
      },
      body,
    }).catch(() => {
      // Silently ignore — telemetry must never break the user's app
    });
  } catch {
    // Silently ignore all errors
  }
}
