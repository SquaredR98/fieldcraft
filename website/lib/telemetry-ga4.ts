import type { TelemetryEvent } from "@squaredr/fieldcraft-core";

/** Field counts above this are not real forms; they are someone probing. */
const MAX_PLAUSIBLE_FIELDS = 2000;
const VALID_RUNTIMES = new Set(["node", "browser", "edge", "unknown"]);

/**
 * What arrives at the endpoint: core's event shape, but untrusted — any field
 * may be missing or the wrong type. Typed against core's own `TelemetryEvent`
 * so a renamed field fails the build here instead of silently reading
 * `undefined`, which is how the feature flags were all "false" until 2026-12.
 */
export type IncomingTelemetry = Partial<TelemetryEvent> &
  Pick<TelemetryEvent, "schemaId" | "coreVersion">;

export function isPlausibleTelemetry(input: unknown): input is IncomingTelemetry {
  // JSON.parse also yields null, arrays and bare primitives.
  if (typeof input !== "object" || input === null || Array.isArray(input)) return false;
  const b = input as Record<string, unknown>;

  if (typeof b.schemaId !== "string" || !b.schemaId) return false;
  if (typeof b.coreVersion !== "string" || !b.coreVersion) return false;
  // A version string is the one field this exists to answer, so it has to
  // look like one rather than be any string at all.
  if (!/^\d+\.\d+\.\d+/.test(b.coreVersion)) return false;

  if (b.fieldCount !== undefined) {
    if (typeof b.fieldCount !== "number" || !Number.isFinite(b.fieldCount)) return false;
    if (b.fieldCount < 0 || b.fieldCount > MAX_PLAUSIBLE_FIELDS) return false;
  }
  if (b.runtime !== undefined && !VALID_RUNTIMES.has(String(b.runtime))) return false;
  return true;
}

/** GA4 caps custom dimensions, so send buckets rather than raw counts. */
function sizeBucket(n: number | undefined): string {
  if (n === undefined) return "unknown";
  if (n <= 5) return "1-5";
  if (n <= 15) return "6-15";
  if (n <= 40) return "16-40";
  return "40+";
}

/** Untrusted input: only a real `true` counts. */
const flag = (value: unknown): "true" | "false" => (value === true ? "true" : "false");

/**
 * The GA4 Measurement Protocol body. These params are exactly what the
 * privacy policy (section 3.6) lists — change one, change the other.
 */
export function toGa4Payload(event: IncomingTelemetry) {
  return {
    // The hashed schema id: stable per schema, so we count schemas, not people.
    client_id: event.schemaId,
    non_personalized_ads: true,
    events: [
      {
        name: "engine_init",
        params: {
          core_version: event.coreVersion,
          runtime: event.runtime ?? "unknown",
          field_count_bucket: sizeBucket(event.fieldCount),
          section_count: event.sectionCount ?? 0,
          schema_valid: flag(event.schemaValid),
          uses_conditions: flag(event.usesConditions),
          uses_computed: flag(event.usesComputed),
          uses_drafts: flag(event.usesDrafts),
          engagement_time_msec: "1",
        },
      },
    ],
  };
}
