import type { Question, Section, FormEngineSchema } from "../types/schema";
import type { ConditionExpression } from "../types/conditions";
import type { ValidationResult } from "./create-engine";
import type { MatrixConfig, MultiSelectConfig } from "../types/question-types";
import { runBuiltInRule } from "../validators/built-in";
import { evaluate } from "./condition-evaluator";
import type { ValidatorRegistry } from "../validators/registry";
import { validationMessage, type MessageVars, type ValidationMessageKey } from "../validators/messages";

// eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
const __DEV__ = typeof globalThis !== "undefined" && typeof (globalThis as any).process !== "undefined" && (globalThis as any).process.env?.NODE_ENV !== "production";

/** A rule message that does not block: `severity: "warning"` or `"info"`. */
export type FieldNotice = { message: string; severity: "warning" | "info" };

type RuleOutcome = { errors: string[]; notices: FieldNotice[] };

function say(registry: ValidatorRegistry | undefined, key: ValidationMessageKey, vars?: MessageVars): string {
  return registry?.message?.(key, vars) ?? validationMessage(undefined, key, vars);
}

function runRules(
  field: Question,
  value: unknown,
  allValues: Record<string, unknown>,
  registry?: ValidatorRegistry,
): RuleOutcome {
  const outcome: RuleOutcome = { errors: [], notices: [] };
  for (const rule of field.validation ?? []) {
    if (rule.type === "required") continue;
    // The engine runs async rules itself: on blur, and as the submit gate.
    if (rule.type === "async") continue;
    if (rule.applyIf && !evaluate(rule.applyIf, allValues)) continue;

    let message: string | null = null;
    if (rule.type === "custom") {
      const customFn = registry?.getCustom(rule.name);
      if (customFn) {
        try {
          const error = customFn(value, allValues, rule.params);
          if (error) message = rule.message ?? error;
        } catch (err) {
          const errorMessage = err instanceof Error ? err.message : String(err);
          message = `Custom validator '${rule.name}' threw: ${errorMessage}`;
        }
      } else if (registry && __DEV__) {
        console.warn(`[FieldCraft] Custom validator "${rule.name}" not found in registry. Skipping.`);
      }
    } else {
      message = runBuiltInRule(rule, value, allValues, registry);
    }

    if (!message) continue;
    if (rule.severity === "warning" || rule.severity === "info") {
      outcome.notices.push({ message, severity: rule.severity });
    } else {
      outcome.errors.push(message);
    }
  }
  return outcome;
}

/** The messages that do not block, for a field with a value. Empty when it has none. */
export function fieldNotices(
  field: Question,
  value: unknown,
  allValues: Record<string, unknown>,
  registry?: ValidatorRegistry,
): FieldNotice[] {
  if (value === undefined || value === null || value === "") return [];
  return runRules(field, value, allValues, registry).notices;
}

/**
 * Validate a single field's value against its validation rules.
 * Returns the blocking error messages (empty array = valid).
 */
export function validateField(
  field: Question,
  value: unknown,
  allValues: Record<string, unknown>,
  registry?: ValidatorRegistry,
): string[] {
  const errors: string[] = [];

  if (field.required) {
    const isRequired =
      typeof field.required === "boolean"
        ? field.required
        : evaluate(field.required as ConditionExpression, allValues);

    if (isRequired) {
      const requiredError = runBuiltInRule({ type: "required" }, value, allValues, registry);
      if (requiredError) {
        errors.push(requiredError);
        return errors; // If required fails, don't run other rules
      }
    }
  }

  if (value === undefined || value === null || value === "") {
    return errors;
  }

  errors.push(...runRules(field, value, allValues, registry).errors);

  // ── Config-driven validation (derived from field config, not explicit rules) ──

  // Matrix: config.required ("all" | "any" | "none")
  if (field.type === "matrix") {
    const matrixConfig = field.config as MatrixConfig | undefined;
    const requiredMode = matrixConfig?.required;
    if (requiredMode && requiredMode !== "none") {
      const rows = matrixConfig?.rows ?? [];
      const matrixValue = (value as Record<string, unknown>) ?? {};
      if (requiredMode === "all") {
        const emptyRows = rows.filter(
          (row) => matrixValue[row.value] === undefined || matrixValue[row.value] === null || matrixValue[row.value] === "",
        );
        if (emptyRows.length > 0) {
          errors.push(say(registry, "matrixAll", { remaining: emptyRows.length }));
        }
      } else if (requiredMode === "any") {
        const hasAny = rows.some(
          (row) => matrixValue[row.value] !== undefined && matrixValue[row.value] !== null && matrixValue[row.value] !== "",
        );
        if (!hasAny) {
          errors.push(say(registry, "matrixAny"));
        }
      }
    }
  }

  // MultiSelect: config.minSelections
  if (field.type === "multi_select") {
    const msConfig = field.config as MultiSelectConfig | undefined;
    const min = msConfig?.minSelections;
    if (min != null && min > 0) {
      const count = Array.isArray(value) ? value.length : 0;
      if (count < min) {
        errors.push(say(registry, "minSelections", { min }));
      }
    }
  }

  return errors;
}

/** Async rules: blocking errors and non-blocking notices. `allValues` lets `applyIf` run. */
export async function asyncOutcome(
  field: Question,
  value: unknown,
  registry?: ValidatorRegistry,
  allValues?: Record<string, unknown>,
): Promise<RuleOutcome> {
  const outcome: RuleOutcome = { errors: [], notices: [] };
  if (!field.validation || !registry) return outcome;

  for (const rule of field.validation) {
    if (rule.type !== "async") continue;
    if (rule.applyIf && allValues && !evaluate(rule.applyIf, allValues)) continue;
    const asyncFn = registry.getAsync(rule.endpoint);
    if (!asyncFn) {
      if (__DEV__) console.warn(`[FieldCraft] Async validator "${rule.endpoint}" not found in registry. Skipping.`);
      continue;
    }
    const error = await asyncFn(value, undefined);
    if (!error) continue;
    const message = rule.message ?? error;
    if (rule.severity === "warning" || rule.severity === "info") {
      outcome.notices.push({ message, severity: rule.severity });
    } else {
      outcome.errors.push(message);
    }
  }
  return outcome;
}

export async function validateFieldAsync(
  field: Question,
  value: unknown,
  registry?: ValidatorRegistry,
  allValues?: Record<string, unknown>,
): Promise<string[]> {
  return (await asyncOutcome(field, value, registry, allValues)).errors;
}

/**
 * Validate all visible fields in a section.
 * Skips fields that are hidden (showIf evaluates to false).
 */
export function validateSection(
  section: Section,
  values: Record<string, unknown>,
  registry?: ValidatorRegistry,
): ValidationResult {
  const errors: Record<string, string[]> = {};
  let firstErrorFieldId: string | undefined;

  for (const field of section.questions) {
    // Skip hidden fields
    if (field.showIf && !evaluate(field.showIf, values)) {
      continue;
    }

    // Skip structural/non-input fields
    if (isStructuralField(field.type)) {
      continue;
    }

    const fieldErrors = validateField(field, values[field.id], values, registry);
    if (fieldErrors.length > 0) {
      errors[field.id] = fieldErrors;
      if (!firstErrorFieldId) {
        firstErrorFieldId = field.id;
      }
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    firstErrorFieldId,
    firstErrorSectionId: firstErrorFieldId ? section.id : undefined,
  };
}

/**
 * Validate all visible fields across all visible sections.
 */
export function validateAll(
  schema: FormEngineSchema,
  values: Record<string, unknown>,
  registry?: ValidatorRegistry,
): ValidationResult {
  const allErrors: Record<string, string[]> = {};
  let firstErrorFieldId: string | undefined;
  let firstErrorSectionId: string | undefined;

  for (const section of schema.sections) {
    // Skip hidden sections
    if (section.showIf && !evaluate(section.showIf, values)) {
      continue;
    }

    const result = validateSection(section, values, registry);
    Object.assign(allErrors, result.errors);

    if (!firstErrorFieldId && result.firstErrorFieldId) {
      firstErrorFieldId = result.firstErrorFieldId;
      firstErrorSectionId = section.id;
    }
  }

  return {
    valid: Object.keys(allErrors).length === 0,
    errors: allErrors,
    firstErrorFieldId,
    firstErrorSectionId,
  };
}

/** Structural field types that don't hold values and shouldn't be validated */
function isStructuralField(type: string): boolean {
  return [
    "section_header",
    "info_block",
    "page_break",
    "welcome-screen",
    "thank-you-screen",
    "rich-text",
    "image",
    "video",
    "divider",
    "spacer",
  ].includes(type);
}
