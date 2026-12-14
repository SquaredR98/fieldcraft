/**
 * The usage event core sends on server-side runtimes. Exactly these fields,
 * nothing else — the website's privacy policy (section 3.6) lists them.
 *
 * @since 1.12.0
 */
export type TelemetryEvent = {
  // Schema metadata (anonymized — no content)
  schemaId: string;
  fieldCount: number;
  sectionCount: number;
  fieldTypes: Record<string, number>;

  // Feature flags
  usesConditions: boolean;
  usesComputed: boolean;
  usesDrafts: boolean;
  usesScoring: boolean;
  usesAdapters: boolean;
  usesPrefill: boolean;

  // Environment
  coreVersion: string;
  nodeVersion: string;
  runtime: "node" | "browser" | "edge" | "unknown";

  // Schema validation
  schemaValid: boolean;

  // Timestamp
  timestamp: string;
};
