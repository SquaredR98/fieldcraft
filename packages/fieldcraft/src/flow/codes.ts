import type { QuestionType } from "../types/question-types";
import type { ConditionOperator } from "../types/conditions";
import type { ValidationRule } from "../types/validation";

// Published with flow-map format version 1. Adding a code is a minor change;
// changing one means a new format version.

export const TYPE_CODES = {
  short_text: "st",
  long_text: "lt",
  email: "em",
  phone: "ph",
  phone_international: "pi",
  url: "ur",
  legal_name: "ln",
  number: "nu",
  slider: "sl",
  rating: "ra",
  nps: "np",
  likert: "lk",
  opinion_scale: "os",
  single_select: "ss",
  multi_select: "ms",
  dropdown: "dd",
  boolean: "bo",
  country_select: "cs",
  ranking: "rk",
  date: "da",
  date_range: "dr",
  time: "ti",
  appointment: "ap",
  file_upload: "fu",
  signature: "si",
  image_capture: "ic",
  address: "ad",
  payment: "pa",
  matrix: "mx",
  repeater: "rp",
  calculated: "ca",
  hidden: "hi",
  scoring: "sc",
  section_header: "sh",
  consent: "cn",
  info_block: "ib",
  page_break: "pb",
  "welcome-screen": "ws",
  "thank-you-screen": "ty",
  "rich-text": "rt",
  image: "im",
  video: "vi",
  divider: "dv",
  spacer: "sp",
} as const satisfies Record<QuestionType, string>;

export const OP_CODES = {
  eq: "=",
  neq: "!=",
  gt: ">",
  gte: ">=",
  lt: "<",
  lte: "<=",
  in: "in",
  notIn: "!in",
  exists: "?",
  notExists: "!?",
  isEmpty: "0",
  isNotEmpty: "!0",
  contains: "has",
  notContains: "!has",
  startsWith: "^",
  endsWith: "$",
  between: "..",
  matches: "~",
  matchesRegex: "~r",
  dateAfter: "d>",
  dateBefore: "d<",
  arrayContains: "a+",
  arrayNotContains: "a-",
  lengthGreaterThan: "l>",
  lengthLessThan: "l<",
} as const satisfies Record<ConditionOperator, string>;

// Every rule type the runtime accepts, named explicitly: `ValidationRule` also admits an open `string`.
export type RuntimeRuleType =
  | "required"
  | "min"
  | "max"
  | "minLength"
  | "maxLength"
  | "pattern"
  | "email"
  | "phone"
  | "url"
  | "date"
  | "fileSize"
  | "fileType"
  | "integer"
  | "positiveNumber"
  | "alphanumeric"
  | "noSpecialChars"
  | "minItems"
  | "maxItems"
  | "compareToField"
  | "custom"
  | "async";

// Fails to compile if any of these loses its own variant in ValidationRule.
// (A plain `extends` check would pass vacuously against the open string.)
type MissingRule = {
  [R in RuntimeRuleType]: [Extract<ValidationRule, { type: R }>] extends [never] ? R : never;
}[RuntimeRuleType];
type Assert<T extends true> = T;
export type _RuntimeRulesExist = Assert<[MissingRule] extends [never] ? true : false>;

export const RULE_CODES = {
  required: "rq",
  min: "mn",
  max: "mx",
  minLength: "nl",
  maxLength: "xl",
  pattern: "pt",
  email: "@",
  phone: "tel",
  url: "url",
  date: "dt",
  fileSize: "fs",
  fileType: "ft",
  integer: "int",
  positiveNumber: "pos",
  alphanumeric: "an",
  noSpecialChars: "ns",
  minItems: "ni",
  maxItems: "xi",
  compareToField: "cf",
  custom: "cu",
  async: "as",
} as const satisfies Record<RuntimeRuleType, string>;

// QuestionType is open (consumers register custom field types), so codes
// come from the tables' values. A custom type has no code: the compiler
// (step 1b) carries its name through verbatim.
export type TypeCode = (typeof TYPE_CODES)[keyof typeof TYPE_CODES];
export type OpCode = (typeof OP_CODES)[keyof typeof OP_CODES];
export type RuleCode = (typeof RULE_CODES)[keyof typeof RULE_CODES];

function invert<K extends string, V extends string>(table: Record<K, V>): Record<V, K> {
  return Object.fromEntries(Object.entries(table).map(([k, v]) => [v, k])) as Record<V, K>;
}

export const TYPE_NAMES = invert(TYPE_CODES);
export const OP_NAMES = invert(OP_CODES);
export const RULE_NAMES = invert(RULE_CODES);
