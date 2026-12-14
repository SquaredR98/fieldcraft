// zod/mini: tree-shakable, about a tenth the size of zod's full build.
import * as z from "zod/mini";
// English messages for this parse only: z.config() would change them for
// every zod schema in the host app too.
import en from "zod/v4/locales/en.js";
import type { FormEngineSchema } from "../types/schema";
import { hasNestedRepeat } from "../utils/safe-regex";
import { textRefs } from "../engine/interpolate";

// ---- Non-input types (content/visual blocks that don't collect user input) ----

const NON_INPUT_TYPES = [
  "info_block",
  "section_header",
  "page_break",
  "welcome-screen",
  "thank-you-screen",
  "rich-text",
  "image",
  "video",
  "divider",
  "spacer",
];

const english = en();

const nonEmpty = (message?: string) => z.string().check(z.minLength(1, message));

// ---- Condition Expression (recursive) ----

const conditionOperator = z.enum([
  "eq",
  "neq",
  "gt",
  "gte",
  "lt",
  "lte",
  "in",
  "notIn",
  "exists",
  "notExists",
  "isEmpty",
  "isNotEmpty",
  "contains",
  "notContains",
  "startsWith",
  "endsWith",
  "between",
  "matches",
  "matchesRegex",
  "dateAfter",
  "dateBefore",
  "arrayContains",
  "arrayNotContains",
  "lengthGreaterThan",
  "lengthLessThan",
]);

interface ConditionShape {
  combine?: "AND" | "OR";
  conditions?: unknown[];
  field?: string;
  operator?: string;
  value?: unknown;
}

const conditionExpression: z.ZodMiniType<unknown> = z.lazy(() =>
  z
    .object({
      combine: z.optional(z.enum(["AND", "OR"])),
      conditions: z.optional(z.array(conditionExpression)),
      field: z.optional(z.string()),
      operator: z.optional(conditionOperator),
      value: z.optional(z.unknown()),
    })
    .check(
      z.refine(
        (expr: ConditionShape) => {
          // Must be either a leaf (field+operator) or a group (conditions)
          const isLeaf = expr.field !== undefined && expr.operator !== undefined;
          const isGroup = expr.conditions !== undefined && expr.conditions.length > 0;
          const isEmpty = expr.field === undefined && expr.conditions === undefined;
          return isLeaf || isGroup || isEmpty;
        },
        { message: "Condition must be a leaf (field+operator), a group (conditions[]), or empty" },
      ),
    ),
);

// ---- Validation Rules ----

// Every rule carries these. Declared here, not inferred, because the parsed schema is what the engine runs.
const ruleMeta = {
  message: z.optional(z.string()),
  applyIf: z.optional(conditionExpression),
  severity: z.optional(z.enum(["error", "warning", "info"])),
};

const validationRule = z.discriminatedUnion("type", [
  z.object({ type: z.literal("required"), ...ruleMeta }),
  z.object({ type: z.literal("min"), value: z.number(), ...ruleMeta }),
  z.object({ type: z.literal("max"), value: z.number(), ...ruleMeta }),
  z.object({ type: z.literal("minLength"), value: z.number(), ...ruleMeta }),
  z.object({ type: z.literal("maxLength"), value: z.number(), ...ruleMeta }),
  z.object({
    type: z.literal("pattern"),
    regex: z.string(),
    flags: z.optional(z.string()),
    ...ruleMeta,
  }),
  z.object({ type: z.literal("email"), ...ruleMeta }),
  z.object({ type: z.literal("phone"), ...ruleMeta }),
  z.object({ type: z.literal("url"), ...ruleMeta }),
  z.object({
    type: z.literal("date"),
    min: z.optional(z.string()),
    max: z.optional(z.string()),
    ...ruleMeta,
  }),
  z.object({ type: z.literal("fileSize"), maxMb: z.number(), ...ruleMeta }),
  z.object({
    type: z.literal("fileType"),
    accept: z.array(z.string()),
    ...ruleMeta,
  }),
  z.object({ type: z.literal("integer"), ...ruleMeta }),
  z.object({ type: z.literal("positiveNumber"), ...ruleMeta }),
  z.object({ type: z.literal("alphanumeric"), ...ruleMeta }),
  z.object({ type: z.literal("noSpecialChars"), ...ruleMeta }),
  z.object({ type: z.literal("minItems"), value: z.number(), ...ruleMeta }),
  z.object({ type: z.literal("maxItems"), value: z.number(), ...ruleMeta }),
  z.object({
    type: z.literal("compareToField"),
    fieldId: z.string(),
    operator: z.enum(["eq", "neq", "gt", "gte", "lt", "lte"]),
    ...ruleMeta,
  }),
  z.object({
    type: z.literal("custom"),
    name: z.string(),
    params: z.optional(z.record(z.string(), z.unknown())),
    ...ruleMeta,
  }),
  z.object({
    type: z.literal("async"),
    endpoint: z.string(),
    debounceMs: z.optional(z.number()),
    ...ruleMeta,
  }),
]);

// ---- Question Config (permissive — each type has its own shape but we validate loosely) ----
// Loose so extra fields from vertical packs are allowed.

const questionConfig = z.looseObject({
  type: z.string(),
});

// ---- Option ----

const optionSchema = z.object({
  label: z.string(),
  value: z.union([z.string(), z.number(), z.boolean()]),
  helpText: z.optional(z.string()),
  icon: z.optional(z.string()),
  exclusive: z.optional(z.boolean()),
});

// ---- Question Layout ----

const questionLayout = z.object({
  width: z.optional(z.enum(["full", "half", "third"])),
  columns: z.optional(z.number()),
  span: z.optional(z.int().check(z.gte(1), z.lte(12))),
  newRow: z.optional(z.boolean()),
  order: z.optional(z.int()),
  // Listed so parsing keeps them: zod drops keys a schema does not name.
  className: z.optional(z.string()),
  style: z.optional(z.record(z.string(), z.string())),
});

// ---- Question ----

const textFormat = z.enum(["plain", "markdown"]);

const questionSchema = z.object({
  id: nonEmpty("Question ID is required"),
  type: nonEmpty("Question type is required"),
  label: z.string(),
  labelFormat: z.optional(textFormat),
  helpText: z.optional(z.string()),
  helpTextFormat: z.optional(textFormat),
  placeholder: z.optional(z.string()),
  required: z.optional(z.union([z.boolean(), conditionExpression])),
  showIf: z.optional(conditionExpression),
  disabled: z.optional(z.union([z.boolean(), conditionExpression])),
  step: z.optional(z.boolean()),
  validation: z.optional(z.array(validationRule)),
  prefillKey: z.optional(z.string()),
  config: z.optional(questionConfig),
  options: z.optional(z.array(optionSchema)),
  layout: z.optional(questionLayout),
  customProps: z.optional(z.record(z.string(), z.unknown())),
});

// ---- Jump Rule + Section Exit ----

const jumpRule = z.object({
  condition: conditionExpression,
  jumpTo: nonEmpty(),
});

const sectionExitAction = z.object({
  rules: z.array(jumpRule),
  default: z.optional(z.string()),
});

// ---- Section ----

const sectionSchema = z.object({
  id: nonEmpty("Section ID is required"),
  title: z.string(),
  description: z.optional(z.string()),
  presentation: z.optional(z.enum(["full", "compact", "hidden"])),
  showIf: z.optional(conditionExpression),
  questions: z.array(questionSchema).check(z.minLength(1, "Section must have at least one question")),
  onExit: z.optional(sectionExitAction),
});

// ---- Branding ----

const brandingConfig = z.object({
  logoUrl: z.optional(z.string()),
  logoAlt: z.optional(z.string()),
  faviconUrl: z.optional(z.string()),
  poweredBy: z.optional(z.boolean()),
});

// ---- Settings ----

const prefillConfig = z.object({
  source: z.enum(["props", "url", "both"]),
  paramPrefix: z.optional(z.string()),
  // transform is a function — can't validate with Zod, skipped
});

const formSettings = z.object({
  displayMode: z.optional(z.enum(["classic", "stepped", "conversational"])),
  review: z.optional(z.boolean()),
  allowDraftSave: z.optional(z.boolean()),
  draftStorage: z.optional(z.enum(["local", "server", "both"])),
  draftTtlHours: z.optional(z.number()),
  showProgress: z.optional(z.boolean()),
  progressStyle: z.optional(z.enum(["bar", "steps", "percentage"])),
  prefill: z.optional(prefillConfig),
  noPiiInLogs: z.optional(z.boolean()),
  locale: z.optional(z.string()),
  submitButton: z.optional(
    z.object({
      label: z.optional(z.string()),
      loadingLabel: z.optional(z.string()),
      successLabel: z.optional(z.string()),
    }),
  ),
  navigation: z.optional(
    z.object({
      showBack: z.optional(z.boolean()),
      showSectionList: z.optional(z.boolean()),
      nextLabel: z.optional(z.string()),
      backLabel: z.optional(z.string()),
      allowSkip: z.optional(z.boolean()),
    }),
  ),
});

// ---- Submit / Complete actions ----

const submitAction = z.object({
  type: z.enum(["http", "callback", "adapter"]),
  url: z.optional(z.string()),
  method: z.optional(z.enum(["POST", "PUT", "PATCH"])),
  headers: z.optional(z.record(z.string(), z.string())),
});

const completeAction = z.object({
  type: z.enum(["redirect", "message", "callback"]),
  url: z.optional(z.string()),
  message: z.optional(z.string()),
  showSummary: z.optional(z.boolean()),
});

// ---- Root Schema ----

const formEngineSchemaZod = z.object({
  id: nonEmpty("Schema ID is required"),
  version: nonEmpty("Schema version is required"),
  title: nonEmpty("Schema title is required"),
  description: z.optional(z.string()),
  branding: z.optional(brandingConfig),
  settings: z.optional(formSettings),
  sections: z.array(sectionSchema).check(z.minLength(1, "Schema must have at least one section")),
  submitAction: submitAction,
  onComplete: z.optional(completeAction),
});

// ---- Custom Error Class ----

/**
 * One problem found in a schema. Our own shape, so the validator behind it
 * can change without changing this type.
 */
export interface SchemaIssue {
  /** Where the problem is, e.g. `["sections", 0, "questions", 2]`; empty for the whole schema. */
  path: (string | number)[];
  message: string;
  /** A short machine-readable kind, e.g. `"invalid_type"`; `"custom"` for cross-reference checks. */
  code: string;
}

const toIssue = (issue: { path: PropertyKey[]; message: string; code: string }): SchemaIssue => ({
  path: issue.path.map((key) => (typeof key === "symbol" ? String(key) : key)),
  message: issue.message,
  code: issue.code,
});

export class FormEngineSchemaError extends Error {
  public readonly issues: SchemaIssue[];

  constructor(issues: SchemaIssue[]) {
    const messages = issues.map((i) => `  - ${i.path.join(".")}: ${i.message}`);
    super(`Invalid FormEngine schema:\n${messages.join("\n")}`);
    this.name = "FormEngineSchemaError";
    this.issues = issues;
  }
}

// ---- Cross-field validations ----

/** Every schema regex (pattern rules, `matches` conditions) with a nested repeat. */
function unsafeRegexes(schema: unknown): string[] {
  const found: string[] = [];
  const stack: unknown[] = [schema];
  while (stack.length > 0) {
    const node = stack.pop();
    if (typeof node !== "object" || node === null) continue;
    const o = node as Record<string, unknown>;
    const source =
      o.type === "pattern" && typeof o.regex === "string"
        ? o.regex
        : (o.operator === "matches" || o.operator === "matchesRegex") && typeof o.value === "string"
          ? o.value
          : undefined;
    if (source !== undefined && hasNestedRepeat(source)) found.push(source);
    stack.push(...Object.values(o));
  }
  return found;
}

// Answers are kept in objects keyed by these ids, where these keys are unsafe.
const RESERVED_IDS = new Set(["__proto__", "constructor", "prototype"]);

function validateCrossReferences(schema: FormEngineSchema): string[] {
  const errors: string[] = [];
  const sectionIds = new Set<string>();
  const questionIds = new Set<string>();

  for (const source of unsafeRegexes(schema)) {
    errors.push(
      `Regex "${source}" has a nested repeat (a repeated group ending in +, * or {n,}): ` +
        "it can take exponential time on some answers. End each repeat with a fixed " +
        "character, as in ([a-z]+\\.)+, or drop the outer repeat",
    );
  }

  // Collect all IDs and check for duplicates
  for (const section of schema.sections) {
    if (RESERVED_IDS.has(section.id)) {
      errors.push(`Section ID "${section.id}" is reserved: choose another`);
    }
    if (sectionIds.has(section.id)) {
      errors.push(`Duplicate section ID: "${section.id}"`);
    }
    sectionIds.add(section.id);

    for (const question of section.questions) {
      if (RESERVED_IDS.has(question.id)) {
        errors.push(`Question ID "${question.id}" is reserved: choose another`);
      }
      if (questionIds.has(question.id)) {
        errors.push(`Duplicate question ID: "${question.id}"`);
      }
      questionIds.add(question.id);
    }
  }

  // {{field}} in authored text must name a field of the form.
  const textOf = (value: unknown): string[] =>
    typeof value === "string"
      ? [value]
      : Array.isArray(value)
        ? value.flatMap(textOf)
        : value && typeof value === "object"
          ? Object.values(value).flatMap(textOf)
          : [];
  const checkText = (texts: unknown[], path: string) => {
    for (const text of texts.flatMap(textOf)) {
      for (const id of textRefs(text)) {
        if (!questionIds.has(id)) {
          errors.push(`${path}: "{{${id}}}" names no field of the form`);
        }
      }
    }
  };
  for (const section of schema.sections) {
    checkText([section.title, section.description], `sections[${section.id}]`);
    for (const question of section.questions) {
      checkText(
        [question.label, question.helpText, question.placeholder, question.config],
        `questions[${question.id}]`,
      );
    }
  }

  // Validate condition field references
  function checkConditionRefs(expr: unknown, path: string): void {
    if (!expr || typeof expr !== "object") return;
    const cond = expr as Record<string, unknown>;
    if (typeof cond.field === "string" && !questionIds.has(cond.field)) {
      errors.push(`${path}: condition references unknown field "${cond.field}"`);
    }
    if (Array.isArray(cond.conditions)) {
      for (let i = 0; i < cond.conditions.length; i++) {
        checkConditionRefs(cond.conditions[i], `${path}.conditions[${i}]`);
      }
    }
  }

  // Validate jumpTo references
  for (const section of schema.sections) {
    if (section.showIf) {
      checkConditionRefs(section.showIf, `sections[${section.id}].showIf`);
    }

    if (section.onExit) {
      for (let i = 0; i < section.onExit.rules.length; i++) {
        const rule = section.onExit.rules[i];
        if (!sectionIds.has(rule.jumpTo)) {
          errors.push(
            `sections[${section.id}].onExit.rules[${i}].jumpTo: references unknown section "${rule.jumpTo}"`,
          );
        }
        checkConditionRefs(rule.condition, `sections[${section.id}].onExit.rules[${i}].condition`);
      }
      if (section.onExit.default && !sectionIds.has(section.onExit.default)) {
        errors.push(
          `sections[${section.id}].onExit.default: references unknown section "${section.onExit.default}"`,
        );
      }
    }

    for (const question of section.questions) {
      if (question.showIf) {
        checkConditionRefs(
          question.showIf,
          `sections[${section.id}].questions[${question.id}].showIf`,
        );
      }

      for (const rule of question.validation ?? []) {
        if (rule.type === "compareToField" && !questionIds.has(rule.fieldId)) {
          errors.push(
            `questions[${question.id}].validation: compareToField references unknown field "${rule.fieldId}"`,
          );
        }
      }

      // Validate select-type questions have options
      const selectTypes = ["single_select", "multi_select", "dropdown", "ranking"];
      if (
        selectTypes.includes(question.type) &&
        (!question.options || question.options.length === 0)
      ) {
        errors.push(`questions[${question.id}]: type "${question.type}" requires options`);
      }

      // Validate config type matches question type (if config has a type field)
      if (question.config && typeof question.config === "object" && "type" in question.config) {
        const configType = (question.config as { type: string }).type;
        if (configType !== question.type) {
          errors.push(
            `questions[${question.id}]: config.type "${configType}" does not match question type "${question.type}"`,
          );
        }
      }

      // Validate new content/visual types have required config fields
      if (question.type === "image" && question.config) {
        const cfg = question.config as Record<string, unknown>;
        if (!cfg.src || typeof cfg.src !== "string") {
          errors.push(`questions[${question.id}]: type "image" requires config.src`);
        }
        if (!cfg.alt || typeof cfg.alt !== "string") {
          errors.push(`questions[${question.id}]: type "image" requires config.alt`);
        }
      }

      if (question.type === "video" && question.config) {
        const cfg = question.config as Record<string, unknown>;
        if (!cfg.src || typeof cfg.src !== "string") {
          errors.push(`questions[${question.id}]: type "video" requires config.src`);
        }
        if (!cfg.provider || typeof cfg.provider !== "string") {
          errors.push(`questions[${question.id}]: type "video" requires config.provider`);
        }
      }

      if (question.type === "rich-text" && question.config) {
        const cfg = question.config as Record<string, unknown>;
        if (!cfg.content || typeof cfg.content !== "string") {
          errors.push(`questions[${question.id}]: type "rich-text" requires config.content`);
        }
        if (!cfg.format || (cfg.format !== "markdown" && cfg.format !== "html")) {
          errors.push(
            `questions[${question.id}]: type "rich-text" requires config.format ("markdown" or "html")`,
          );
        }
      }

      if (!NON_INPUT_TYPES.includes(question.type) && question.step !== undefined) {
        errors.push(
          `questions[${question.id}]: 'step' is for display fields; "${question.type}" is a question and is always a step`,
        );
      }

      // Warn if non-input type has 'required' field (doesn't make sense for content blocks)
      if (NON_INPUT_TYPES.includes(question.type) && question.required !== undefined) {
        errors.push(
          `questions[${question.id}]: type "${question.type}" is a non-input field and should not have a 'required' property`,
        );
      }
    }
  }

  return errors;
}

// ---- Public API ----

/**
 * Validates a raw schema object against the FormEngine schema definition.
 * Throws FormEngineSchemaError if validation fails.
 * Returns the schema itself, unchanged, on success.
 */
export function validateSchema(schema: unknown): FormEngineSchema {
  // Step 1: Structural validation with Zod
  const result = formEngineSchemaZod.safeParse(schema, { error: english.localeError });
  if (!result.success) {
    throw new FormEngineSchemaError(result.error.issues.map(toIssue));
  }

  const parsed = result.data as FormEngineSchema;

  // Step 2: Cross-reference validation
  const crossErrors = validateCrossReferences(parsed);
  if (crossErrors.length > 0) {
    throw new FormEngineSchemaError(
      crossErrors.map((message) => ({
        code: "custom",
        path: [],
        message,
      })),
    );
  }

  // The input, not `parsed`: parsing drops every key the check does not
  // list, and the engine must get what the developer wrote.
  return schema as FormEngineSchema;
}
