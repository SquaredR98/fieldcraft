import { z } from "zod";
import type { FormEngineSchema } from "../types/schema";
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

const conditionExpression: z.ZodType<unknown> = z.lazy(() =>
  z
    .object({
      combine: z.enum(["AND", "OR"]).optional(),
      conditions: z.array(conditionExpression).optional(),
      field: z.string().optional(),
      operator: conditionOperator.optional(),
      value: z.unknown().optional(),
    })
    .refine(
      (expr) => {
        // Must be either a leaf (field+operator) or a group (conditions)
        const isLeaf = expr.field !== undefined && expr.operator !== undefined;
        const isGroup = expr.conditions !== undefined && expr.conditions.length > 0;
        const isEmpty = expr.field === undefined && expr.conditions === undefined;
        return isLeaf || isGroup || isEmpty;
      },
      { message: "Condition must be a leaf (field+operator), a group (conditions[]), or empty" },
    ),
);

// ---- Validation Rules ----

// Every rule carries these. Declared here, not inferred, because the parsed schema is what the engine runs.
const ruleMeta = {
  message: z.string().optional(),
  applyIf: conditionExpression.optional(),
  severity: z.enum(["error", "warning", "info"]).optional(),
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
    flags: z.string().optional(),
    ...ruleMeta,
  }),
  z.object({ type: z.literal("email"), ...ruleMeta }),
  z.object({ type: z.literal("phone"), ...ruleMeta }),
  z.object({ type: z.literal("url"), ...ruleMeta }),
  z.object({
    type: z.literal("date"),
    min: z.string().optional(),
    max: z.string().optional(),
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
    params: z.record(z.unknown()).optional(),
    ...ruleMeta,
  }),
  z.object({
    type: z.literal("async"),
    endpoint: z.string(),
    debounceMs: z.number().optional(),
    ...ruleMeta,
  }),
]);

// ---- Question Config (permissive — each type has its own shape but we validate loosely) ----
// We use passthrough so extra fields from vertical packs are allowed.

const questionConfig = z
  .object({
    type: z.string(),
  })
  .passthrough();

// ---- Option ----

const optionSchema = z.object({
  label: z.string(),
  value: z.union([z.string(), z.number(), z.boolean()]),
  helpText: z.string().optional(),
  icon: z.string().optional(),
  exclusive: z.boolean().optional(),
});

// ---- Question Layout ----

const questionLayout = z.object({
  width: z.enum(["full", "half", "third"]).optional(),
  columns: z.number().optional(),
  span: z.number().int().min(1).max(12).optional(),
  newRow: z.boolean().optional(),
  order: z.number().int().optional(),
  // Listed so parsing keeps them: zod drops keys a schema does not name.
  className: z.string().optional(),
  style: z.record(z.string()).optional(),
});

// ---- Question ----

const textFormat = z.enum(["plain", "markdown"]);

const questionSchema = z.object({
  id: z.string().min(1, "Question ID is required"),
  type: z.string().min(1, "Question type is required"),
  label: z.string(),
  labelFormat: textFormat.optional(),
  helpText: z.string().optional(),
  helpTextFormat: textFormat.optional(),
  placeholder: z.string().optional(),
  required: z.union([z.boolean(), conditionExpression]).optional(),
  showIf: conditionExpression.optional(),
  disabled: z.union([z.boolean(), conditionExpression]).optional(),
  step: z.boolean().optional(),
  validation: z.array(validationRule).optional(),
  prefillKey: z.string().optional(),
  config: questionConfig.optional(),
  options: z.array(optionSchema).optional(),
  layout: questionLayout.optional(),
  customProps: z.record(z.unknown()).optional(),
});

// ---- Jump Rule + Section Exit ----

const jumpRule = z.object({
  condition: conditionExpression,
  jumpTo: z.string().min(1),
});

const sectionExitAction = z.object({
  rules: z.array(jumpRule),
  default: z.string().optional(),
});

// ---- Section ----

const sectionSchema = z.object({
  id: z.string().min(1, "Section ID is required"),
  title: z.string(),
  description: z.string().optional(),
  presentation: z.enum(["full", "compact", "hidden"]).optional(),
  showIf: conditionExpression.optional(),
  questions: z.array(questionSchema).min(1, "Section must have at least one question"),
  onExit: sectionExitAction.optional(),
});

// ---- Branding ----

const brandingConfig = z.object({
  logoUrl: z.string().optional(),
  logoAlt: z.string().optional(),
  faviconUrl: z.string().optional(),
  poweredBy: z.boolean().optional(),
});

// ---- Settings ----

const prefillConfig = z.object({
  source: z.enum(["props", "url", "both"]),
  paramPrefix: z.string().optional(),
  // transform is a function — can't validate with Zod, skipped
});

const formSettings = z.object({
  displayMode: z.enum(["classic", "stepped", "conversational"]).optional(),
  review: z.boolean().optional(),
  allowDraftSave: z.boolean().optional(),
  draftStorage: z.enum(["local", "server", "both"]).optional(),
  draftTtlHours: z.number().optional(),
  showProgress: z.boolean().optional(),
  progressStyle: z.enum(["bar", "steps", "percentage"]).optional(),
  prefill: prefillConfig.optional(),
  noPiiInLogs: z.boolean().optional(),
  locale: z.string().optional(),
  submitButton: z
    .object({
      label: z.string().optional(),
      loadingLabel: z.string().optional(),
      successLabel: z.string().optional(),
    })
    .optional(),
  navigation: z
    .object({
      showBack: z.boolean().optional(),
      showSectionList: z.boolean().optional(),
      nextLabel: z.string().optional(),
      backLabel: z.string().optional(),
      allowSkip: z.boolean().optional(),
    })
    .optional(),
});

// ---- Submit / Complete actions ----

const submitAction = z.object({
  type: z.enum(["http", "callback", "adapter"]),
  url: z.string().optional(),
  method: z.enum(["POST", "PUT", "PATCH"]).optional(),
  headers: z.record(z.string()).optional(),
});

const completeAction = z.object({
  type: z.enum(["redirect", "message", "callback"]),
  url: z.string().optional(),
  message: z.string().optional(),
  showSummary: z.boolean().optional(),
});

// ---- Root Schema ----

const formEngineSchemaZod = z.object({
  id: z.string().min(1, "Schema ID is required"),
  version: z.string().min(1, "Schema version is required"),
  title: z.string().min(1, "Schema title is required"),
  description: z.string().optional(),
  branding: brandingConfig.optional(),
  settings: formSettings.optional(),
  sections: z.array(sectionSchema).min(1, "Schema must have at least one section"),
  submitAction: submitAction,
  onComplete: completeAction.optional(),
});

// ---- Custom Error Class ----

export class FormEngineSchemaError extends Error {
  public readonly issues: z.ZodIssue[];

  constructor(issues: z.ZodIssue[]) {
    const messages = issues.map((i) => `  - ${i.path.join(".")}: ${i.message}`);
    super(`Invalid FormEngine schema:\n${messages.join("\n")}`);
    this.name = "FormEngineSchemaError";
    this.issues = issues;
  }
}

// ---- Cross-field validations ----

function validateCrossReferences(schema: FormEngineSchema): string[] {
  const errors: string[] = [];
  const sectionIds = new Set<string>();
  const questionIds = new Set<string>();

  // Collect all IDs and check for duplicates
  for (const section of schema.sections) {
    if (sectionIds.has(section.id)) {
      errors.push(`Duplicate section ID: "${section.id}"`);
    }
    sectionIds.add(section.id);

    for (const question of section.questions) {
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
  const result = formEngineSchemaZod.safeParse(schema);
  if (!result.success) {
    throw new FormEngineSchemaError(result.error.issues);
  }

  const parsed = result.data as FormEngineSchema;

  // Step 2: Cross-reference validation
  const crossErrors = validateCrossReferences(parsed);
  if (crossErrors.length > 0) {
    throw new FormEngineSchemaError(
      crossErrors.map((message) => ({
        code: "custom" as const,
        path: [],
        message,
      })),
    );
  }

  // The input, not `parsed`: parsing drops every key the check does not
  // list, and the engine must get what the developer wrote.
  return schema as FormEngineSchema;
}
