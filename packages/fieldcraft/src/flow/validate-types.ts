import { lookup } from "./encoding";

// The value types the engine relies on. The lean path skips zod, so these are
// checked here instead — on a flow map, which may arrive over the network.

type Report = { add: (path: string, message: string) => void };
type Kind = "number" | "string" | "boolean" | "string[]" | "array" | "object";

const DESCRIBE: Record<Kind, string> = {
  number: "a number",
  string: "a string",
  boolean: "true or false",
  "string[]": "a list of strings",
  array: "a list",
  object: "an object",
};

function is(kind: Kind, v: unknown): boolean {
  switch (kind) {
    case "number":
      return typeof v === "number" && Number.isFinite(v);
    case "string":
      return typeof v === "string";
    case "boolean":
      return typeof v === "boolean";
    case "string[]":
      return Array.isArray(v) && v.every((x) => typeof x === "string");
    case "array":
      return Array.isArray(v);
    default:
      return typeof v === "object" && v !== null && !Array.isArray(v);
  }
}

/** Each rule's positional arguments: [kind, optional]. Missing middle values travel as null. */
const RULE_ARGS: Record<string, readonly (readonly [Kind, boolean])[]> = {
  rq: [],
  "@": [],
  tel: [],
  url: [],
  mn: [["number", false]],
  mx: [["number", false]],
  nl: [["number", false]],
  xl: [["number", false]],
  fs: [["number", false]],
  pt: [
    ["string", false],
    ["string", true],
  ],
  dt: [
    ["string", true],
    ["string", true],
  ],
  ft: [["string[]", false]],
  cu: [
    ["string", false],
    ["object", true],
  ],
  as: [
    ["string", false],
    ["number", true],
  ],
};

/** Custom (x:) rules are not checked: their arguments are the consumer's own. */
export function checkRuleArgs(code: unknown, args: unknown[], path: string, report: Report): void {
  const spec = typeof code === "string" ? lookup(RULE_ARGS, code) : undefined;
  if (!spec) {
    return;
  }
  if (args.length > spec.length) {
    report.add(path, `takes at most ${spec.length} arguments`);
    return;
  }
  spec.forEach(([kind, optional], i) => {
    const value = args[i];
    if (value === undefined || value === null) {
      if (!optional) {
        report.add(path, `argument ${i + 1} is required`);
      }
    } else if (!is(kind, value)) {
      report.add(path, `argument ${i + 1} must be ${DESCRIBE[kind]}`);
    }
  });
}

export function checkOptionValues(values: unknown[], path: string, report: Report): void {
  values.forEach((value, i) => {
    if (!["string", "number", "boolean"].includes(typeof value)) {
      report.add(`${path}[${i}]`, "option value must be a string, number or true/false");
    }
  });
}

/** The logic config keys the engine reads, and their types. Unlisted keys are not checked. */
const CONFIG_KINDS: Record<string, Kind> = {
  type: "string",
  min: "number",
  max: "number",
  step: "number",
  decimalPlaces: "number",
  maxLength: "number",
  minSelections: "number",
  maxSelections: "number",
  minEntries: "number",
  maxEntries: "number",
  defaultEntries: "number",
  maxFiles: "number",
  maxSizeMb: "number",
  duration: "number",
  minuteStep: "number",
  maxRangeDays: "number",
  amount: "number",
  labels: "number",
  expression: "string",
  amountField: "string",
  currency: "string",
  timezone: "string",
  timezoneField: "string",
  consentVersion: "string",
  paramName: "string",
  cookieName: "string",
  source: "string",
  inputType: "string",
  minDate: "string",
  maxDate: "string",
  allowOther: "boolean",
  multiple: "boolean",
  disablePast: "boolean",
  disableFuture: "boolean",
  requireTypedName: "boolean",
  recordTimestamp: "boolean",
  accept: "string[]",
  excludeCountries: "string[]",
  countryRestrictions: "string[]",
  slots: "array",
  items: "array",
  rows: "array",
  columns: "array",
  options: "array",
  scoreRanges: "array",
};

/** `fields` is address parts (strings) on an address, nested questions on a repeater. */
function kindOf(typeCode: string, key: string): Kind | undefined {
  if (key === "fields") {
    return typeCode === "ad" ? "string[]" : "array";
  }
  return lookup(CONFIG_KINDS, key);
}

export function checkConfigValues(
  typeCode: string,
  g: Record<string, unknown>,
  path: string,
  report: Report,
): void {
  for (const [key, value] of Object.entries(g)) {
    const kind = kindOf(typeCode, key);
    if (kind && !is(kind, value)) {
      report.add(`${path}.${key}`, `must be ${DESCRIBE[kind]}`);
    }
  }
}
