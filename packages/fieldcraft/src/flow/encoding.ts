// Shared by compile and expand so the two directions cannot drift apart.

/** Each rule's parameters, in positional order. Missing middle values travel as null. */
export const RULE_PARAMS: Record<string, readonly string[]> = {
  required: [],
  min: ["value"],
  max: ["value"],
  minLength: ["value"],
  maxLength: ["value"],
  pattern: ["regex", "flags"],
  email: [],
  phone: [],
  url: [],
  date: ["min", "max"],
  fileSize: ["maxMb"],
  fileType: ["accept"],
  integer: [],
  positiveNumber: [],
  alphanumeric: [],
  noSpecialChars: [],
  minItems: ["value"],
  maxItems: ["value"],
  compareToField: ["fieldId", "operator"],
  custom: ["name", "params"],
  async: ["endpoint", "debounceMs"],
};

/** Rule keys that are not parameters. */
export const RULE_META = new Set(["type", "message", "applyIf", "severity"]);

export const SEVERITY = { error: 0, warning: 1, info: 2 } as const;
export const VALIDATE_ON = { blur: 0, change: 1, submit: 2 } as const;
export const MODE = { classic: 0, stepped: 1, conversational: 2 } as const;
export const FORMAT = { plain: 0, markdown: 1 } as const;

export const QUESTION_LOGIC = new Set([
  "id",
  "type",
  "required",
  "showIf",
  "disabled",
  "readonly",
  "step",
  "validation",
  "validateOn",
  "prefillKey",
  "options",
]);
export const QUESTION_CONTENT = new Set([
  "label",
  "labelFormat",
  "helpText",
  "helpTextFormat",
  "placeholder",
  "config",
  "layout",
  "ariaLabel",
  "ariaDescription",
  "customProps",
]);
export const SECTION_KEYS = new Set([
  "id",
  "title",
  "description",
  "showIf",
  "questions",
  "onExit",
  "presentation",
]);
export const OPTION_KEYS = new Set(["value", "label", "helpText", "icon", "exclusive"]);

/**
 * Which `config` keys are logic or runtime, per question type (spec §5, §6).
 * Unlisted keys are content. When unsure, logic — text in the flow map is the
 * dangerous direction, logic in content only hides it from the engine.
 *   items: arrays of objects split per item (these keys go to the flow map)
 *   count: arrays whose length is logic and whose entries are text
 *   nested: an array of question-shaped fields, compiled recursively
 */
export type ConfigRule = {
  logic?: readonly string[];
  runtime?: readonly string[];
  items?: Record<string, readonly string[]>;
  count?: readonly string[];
  nested?: string;
};

export const CONFIG_RULES: Record<string, ConfigRule> = {
  short_text: { logic: ["maxLength", "inputType"] },
  long_text: { logic: ["maxLength"] },
  number: { logic: ["min", "max", "step", "decimalPlaces"] },
  slider: { logic: ["min", "max", "step"] },
  rating: { logic: ["max"] },
  likert: { count: ["labels"] },
  opinion_scale: { logic: ["min", "max", "step"] },
  single_select: { logic: ["allowOther"] },
  multi_select: { logic: ["minSelections", "maxSelections", "allowOther"] },
  dropdown: { logic: ["multiple", "allowOther"] },
  country_select: { logic: ["excludeCountries"] },
  ranking: { items: { items: ["value"] } },
  date: { logic: ["minDate", "maxDate", "disablePast", "disableFuture"] },
  date_range: { logic: ["minDate", "maxDate", "maxRangeDays"] },
  time: { logic: ["minuteStep"] },
  appointment: {
    logic: ["slots", "duration", "timezone", "timezoneField"],
    runtime: ["slotsUrl", "embedUrl"],
  },
  file_upload: {
    logic: ["accept", "maxSizeMb", "maxFiles"],
    runtime: ["uploadUrl", "storageProvider", "publicKey", "headers"],
  },
  signature: { logic: ["requireTypedName"] },
  image_capture: { logic: ["maxSizeMb"] },
  address: { logic: ["fields", "countryRestrictions"], runtime: ["apiKey"] },
  payment: {
    logic: ["amount", "amountField", "currency"],
    runtime: ["publicKey", "serverUrl", "responseMapping"],
  },
  matrix: { logic: ["inputType", "required"], items: { rows: ["value"], columns: ["value"] } },
  repeater: { logic: ["minEntries", "maxEntries", "defaultEntries"], nested: "fields" },
  calculated: { logic: ["expression", "decimalPlaces"] },
  hidden: { logic: ["defaultValue", "source", "paramName", "cookieName"] },
  scoring: { items: { options: ["value", "score"], scoreRanges: ["min", "max"] } },
  consent: { logic: ["consentVersion", "recordTimestamp"] },
};

/** "L" = logic (flow map), "R" = runtime (host-supplied). Unlisted = content. */
export type SplitSpec = { [key: string]: "L" | "R" | SplitSpec };

export const SETTINGS_SPLIT: SplitSpec = {
  displayMode: "L",
  review: "L",
  allowDraftSave: "L",
  draftStorage: "L",
  draftTtlHours: "L",
  noPiiInLogs: "L",
  serverUrl: "R",
  prefill: { source: "L", paramPrefix: "L", transform: "R" },
  navigation: { allowSkip: "L" },
};

export const SUBMIT_SPLIT: SplitSpec = { type: "L", url: "R", method: "R", headers: "R" };

type Plain = Record<string, unknown>;
const isPlain = (v: unknown): v is Plain => !!v && typeof v === "object" && !Array.isArray(v);

type Parts = { logic: Plain; content: Plain; runtime: Plain };

/** A nested object under a nested spec: its parts go into the matching buckets. */
function splitNested(key: string, value: Plain, spec: SplitSpec, parts: Parts): void {
  const part = splitBy(value, spec);
  if (part.logic) {
    parts.logic[key] = part.logic;
  }
  if (part.runtime) {
    parts.runtime[key] = part.runtime;
  }
  // An object that splits into nothing stays in content, so it round-trips.
  if (part.content || (!part.logic && !part.runtime)) {
    parts.content[key] = part.content ?? {};
  }
}

/** Split an object three ways by a spec. Unlisted keys are content. */
export function splitBy(
  obj: Plain,
  spec: SplitSpec,
): { logic?: Plain; content?: Plain; runtime?: Plain } {
  const parts: Parts = { logic: {}, content: {}, runtime: {} };
  for (const [key, value] of Object.entries(obj)) {
    if (value === undefined) {
      continue;
    }
    const rule = lookup(spec, key);
    if (rule === "L") {
      parts.logic[key] = value;
    } else if (rule === "R") {
      parts.runtime[key] = value;
    } else if (rule && isPlain(value)) {
      splitNested(key, value, rule, parts);
    } else {
      parts.content[key] = value;
    }
  }
  const some = (o: Plain) => (Object.keys(o).length ? o : undefined);
  return { logic: some(parts.logic), content: some(parts.content), runtime: some(parts.runtime) };
}

/** Inverse of splitBy: merge disjoint parts back, recursing into plain objects. */
export function mergeParts(...parts: (Plain | undefined)[]): Plain {
  const out: Plain = {};
  for (const part of parts) {
    if (!part) {
      continue;
    }
    for (const [key, value] of Object.entries(part)) {
      if (FORBIDDEN_KEYS.has(key)) {
        continue;
      }
      out[key] = isPlain(out[key]) && isPlain(value) ? mergeParts(out[key] as Plain, value) : value;
    }
  }
  return out;
}

export function reverse<K extends string, V extends number>(
  table: Record<K, V>,
): Record<number, K> {
  return Object.fromEntries(Object.entries(table).map(([k, v]) => [v, k]));
}

/** Own-property lookup, so a type named "constructor" is never mistaken for a code. */
export function lookup<T>(table: Record<string, T>, key: string): T | undefined {
  return Object.prototype.hasOwnProperty.call(table, key) ? table[key] : undefined;
}

/** Condition group combinators. An unspecified combine travels as "*". */
export const COMBINE: Record<string, "&" | "|"> = { AND: "&", OR: "|" };
export const COMBINE_NAME = { "&": "AND", "|": "OR" } as const;

/** Question text fields copied as-is: [schema key, content key]. Both directions use it. */
export const TEXT_FIELDS = [
  ["helpText", "h"],
  ["placeholder", "ph"],
  ["ariaLabel", "a"],
  ["ariaDescription", "ad"],
  ["layout", "lay"],
  ["customProps", "cp"],
] as const;

/** Question keys whose value is a format flag: [schema key, content key]. */
export const FORMAT_FIELDS = [
  ["labelFormat", "lf"],
  ["helpTextFormat", "hf"],
] as const;

/**
 * Keys that would rewrite an object's prototype if copied from untrusted JSON
 * (JSON.parse makes "__proto__" an ordinary own key). Never copied, and the
 * validator rejects input containing them.
 */
export const FORBIDDEN_KEYS = new Set(["__proto__", "constructor", "prototype"]);

/** Object.assign for untrusted sources: own keys only, never a forbidden key. */
export function safeAssign<T extends object>(target: T, source: unknown): T {
  if (!source || typeof source !== "object") {
    return target;
  }
  for (const [key, value] of Object.entries(source)) {
    if (!FORBIDDEN_KEYS.has(key)) {
      (target as Record<string, unknown>)[key] = value;
    }
  }
  return target;
}
