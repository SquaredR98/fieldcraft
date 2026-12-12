import type { ValidationRule } from "../types/validation";
import type { ValidatorRegistry } from "./registry";
import { validationMessage, type MessageVars, type ValidationMessageKey } from "./messages";

type Say = (key: ValidationMessageKey, vars?: MessageVars) => string;

/**
 * Executes a single built-in validation rule against a field value.
 *
 * This is the core dispatcher for FieldCraft's built-in validators.
 * Each rule type maps to a focused validator function. Rules with
 * `type: "custom"` or `type: "async"` are handled by the validation
 * runner, not here — this function returns `null` for those.
 *
 * All validators (except `required`) return `null` for empty values,
 * following the convention that emptiness is only an error when
 * `{ type: "required" }` is explicitly present.
 *
 * @param rule - The validation rule from the schema (e.g., `{ type: "email" }` or `{ type: "min", value: 0 }`).
 * @param value - The current field value to validate.
 * @param _allValues - All form values (reserved for cross-field validation; unused by built-in rules).
 * @param registry - Supplies the engine's `messages`; a rule's own `message` wins.
 * @returns An error message string if validation fails, or `null` if it passes.
 *
 * @example
 * ```typescript
 * runBuiltInRule({ type: "required" }, "");          // the "required" message
 * runBuiltInRule({ type: "required" }, "hello");     // null
 * runBuiltInRule({ type: "email" }, "bad");          // the "email" message
 * runBuiltInRule({ type: "min", value: 5 }, 3);      // the "min" message, {min} = 5
 * runBuiltInRule({ type: "custom", name: "x" }, ""); // null (handled elsewhere)
 * ```
 *
 * @since 1.0.0
 */
export function runBuiltInRule(
  rule: ValidationRule,
  value: unknown,
  allValues?: Record<string, unknown>,
  registry?: Pick<ValidatorRegistry, "message">,
): string | null {
  const say: Say = (key, vars) => rule.message ?? registry?.message?.(key, vars) ?? validationMessage(undefined, key, vars);
  switch (rule.type) {
    case "required":
      return validateRequired(value, say);

    case "min":
      return validateMin(value, rule.value, say);

    case "max":
      return validateMax(value, rule.value, say);

    case "minLength":
      return validateMinLength(value, rule.value, say);

    case "maxLength":
      return validateMaxLength(value, rule.value, say);

    case "pattern":
      return validatePattern(value, rule.regex, rule.flags, say);

    case "email":
      return validateEmail(value, say);

    case "phone":
      return validatePhone(value, say);

    case "url":
      return validateUrl(value, say);

    case "date":
      return validateDate(value, rule.min, rule.max, say);

    case "fileSize":
      return validateFileSize(value, rule.maxMb, say);

    case "fileType":
      return validateFileType(value, rule.accept, say);

    case "integer":
      return validateInteger(value, say);

    case "positiveNumber":
      return validatePositiveNumber(value, say);

    case "alphanumeric":
      return validateAlphanumeric(value, say);

    case "noSpecialChars":
      return validateNoSpecialChars(value, say);

    case "minItems":
      return validateMinItems(value, rule.value, say);

    case "maxItems":
      return validateMaxItems(value, rule.value, say);

    case "compareToField":
      return validateCompareToField(value, rule.fieldId, rule.operator, allValues ?? {}, say);

    // Custom and async validators are handled by the validation runner, not here
    case "custom":
    case "async":
      return null;

    default:
      return null;
  }
}

// ---- Individual validators ----

/**
 * Checks if a value is considered "empty" for validation purposes.
 * Empty values: `undefined`, `null`, `""` (empty string), `[]` (empty array).
 *
 * All validators except `required` skip empty values — emptiness is only
 * an error when `{ type: "required" }` is explicitly present in the rules.
 */
function isEmpty(value: unknown): boolean {
  return value === undefined || value === null || value === "" ||
    (Array.isArray(value) && value.length === 0);
}

/**
 * Validates that a field has a non-empty value.
 * Empty means: `undefined`, `null`, `""`, or `[]`.
 * `false` is considered a valid value (for boolean/checkbox fields).
 *
 * Schema usage: `{ type: "required" }`
 *
 * @param value - The field value.
 * @param say - The text for a message key: the rule's own `message`, else the engine's.
 * @since 1.0.0
 */
function validateRequired(value: unknown, say: Say): string | null {
  if (isEmpty(value)) {
    return say("required");
  }
  if (typeof value === "boolean") return null; // false is a valid boolean answer
  return null;
}

/**
 * Validates that a numeric value is greater than or equal to a minimum.
 * Non-numeric and empty values pass (combine with `required` for mandatory fields).
 *
 * Schema usage: `{ type: "min", value: 0 }`
 *
 * @param value - The field value (coerced to number via `Number()`).
 * @param min - The minimum allowed value (inclusive).
 * @param say - The text for a message key: the rule's own `message`, else the engine's.
 * @since 1.0.0
 */
function validateMin(value: unknown, min: number, say: Say): string | null {
  if (isEmpty(value)) return null; // Don't validate empty (use "required" for that)
  const num = Number(value);
  if (isNaN(num)) return null;
  if (num < min) {
    return say("min", { min });
  }
  return null;
}

/**
 * Validates that a numeric value is less than or equal to a maximum.
 * Non-numeric and empty values pass.
 *
 * Schema usage: `{ type: "max", value: 100 }`
 *
 * @param value - The field value (coerced to number via `Number()`).
 * @param max - The maximum allowed value (inclusive).
 * @param say - The text for a message key: the rule's own `message`, else the engine's.
 * @since 1.0.0
 */
function validateMax(value: unknown, max: number, say: Say): string | null {
  if (isEmpty(value)) return null;
  const num = Number(value);
  if (isNaN(num)) return null;
  if (num > max) {
    return say("max", { max });
  }
  return null;
}

/**
 * Validates that a string value meets a minimum character length.
 * Empty values pass.
 *
 * Schema usage: `{ type: "minLength", value: 3 }`
 *
 * @param value - The field value (coerced to string via `String()`).
 * @param minLen - The minimum number of characters required.
 * @param say - The text for a message key: the rule's own `message`, else the engine's.
 * @since 1.0.0
 */
function validateMinLength(value: unknown, minLen: number, say: Say): string | null {
  if (isEmpty(value)) return null;
  const str = String(value);
  if (str.length < minLen) {
    return say("minLength", { min: minLen });
  }
  return null;
}

/**
 * Validates that a string value does not exceed a maximum character length.
 * Empty values pass.
 *
 * Schema usage: `{ type: "maxLength", value: 500 }`
 *
 * @param value - The field value (coerced to string via `String()`).
 * @param maxLen - The maximum number of characters allowed.
 * @param say - The text for a message key: the rule's own `message`, else the engine's.
 * @since 1.0.0
 */
function validateMaxLength(value: unknown, maxLen: number, say: Say): string | null {
  if (isEmpty(value)) return null;
  const str = String(value);
  if (str.length > maxLen) {
    return say("maxLength", { max: maxLen });
  }
  return null;
}

/**
 * Validates that a string value matches a regular expression pattern.
 * Empty values pass. Invalid regex patterns are treated as validation failures.
 *
 * Schema usage: `{ type: "pattern", regex: "^[A-Z]{2}\\d{4}$", flags: "i" }`
 *
 * @param value - The field value (coerced to string via `String()`).
 * @param regex - The regular expression pattern string.
 * @param flags - Optional regex flags (e.g., `"i"` for case-insensitive).
 * @param say - The text for a message key: the rule's own `message`, else the engine's.
 * @since 1.0.0
 */
function validatePattern(
  value: unknown,
  regex: string,
  flags: string | undefined,
  say: Say,
): string | null {
  if (isEmpty(value)) return null;
  try {
    const re = new RegExp(regex, flags);
    if (!re.test(String(value))) {
      return say("pattern");
    }
  } catch {
    return say("pattern");
  }
  return null;
}

/**
 * Email regex: requires `local@domain.tld` where TLD is at least 2 characters.
 * Rejects single-char TLDs like `user@example.c` while accepting `user@example.co`.
 *
 * @since 1.3.6 — Updated from `{1,}` to `{2,}` for TLD check.
 */
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Validates that a value is a well-formed email address.
 * Uses a practical regex that catches common mistakes without
 * over-rejecting valid addresses.
 *
 * Schema usage: `{ type: "email" }`
 *
 * @param value - The field value (coerced to string).
 * @param say - The text for a message key: the rule's own `message`, else the engine's.
 * @since 1.0.0
 */
function validateEmail(value: unknown, say: Say): string | null {
  if (isEmpty(value)) return null;
  if (!EMAIL_REGEX.test(String(value))) {
    return say("email");
  }
  return null;
}

/**
 * Phone regex: accepts common international formats.
 * Allows: digits, spaces, dashes, parentheses, and leading `+`.
 * Requires 7–20 characters.
 */
const PHONE_REGEX = /^\+?[\d\s\-().]{7,20}$/;

/**
 * Validates that a value is a plausible phone number.
 * Accepts international formats with `+`, parentheses, dashes, and spaces.
 *
 * Schema usage: `{ type: "phone" }`
 *
 * @param value - The field value (coerced to string).
 * @param say - The text for a message key: the rule's own `message`, else the engine's.
 * @since 1.0.0
 */
function validatePhone(value: unknown, say: Say): string | null {
  if (isEmpty(value)) return null;
  if (!PHONE_REGEX.test(String(value))) {
    return say("phone");
  }
  return null;
}

/**
 * Validates that a value is a well-formed URL using the native `URL` constructor.
 * Requires a protocol (e.g., `https://example.com`).
 *
 * Schema usage: `{ type: "url" }`
 *
 * @param value - The field value (coerced to string).
 * @param say - The text for a message key: the rule's own `message`, else the engine's.
 * @since 1.0.0
 */
function validateUrl(value: unknown, say: Say): string | null {
  if (isEmpty(value)) return null;
  try {
    new URL(String(value));
  } catch {
    return say("url");
  }
  return null;
}

/**
 * Validates that a value is a valid date, optionally within a min/max range.
 * Parses via `new Date()`. Range boundaries are ISO date strings (e.g., `"2024-01-01"`).
 *
 * Schema usage: `{ type: "date", min: "2024-01-01", max: "2025-12-31" }`
 *
 * @param value - The field value (coerced to string, then parsed as a Date).
 * @param min - Optional earliest allowed date (ISO string, inclusive).
 * @param max - Optional latest allowed date (ISO string, inclusive).
 * @param say - The text for a message key: the rule's own `message`, else the engine's.
 * @since 1.0.0
 */
function validateDate(
  value: unknown,
  min: string | undefined,
  max: string | undefined,
  say: Say,
): string | null {
  if (isEmpty(value)) return null;
  const date = new Date(String(value));
  if (isNaN(date.getTime())) {
    return say("date");
  }
  if (min) {
    const minDate = new Date(min);
    if (date < minDate) {
      return say("dateAfter", { min });
    }
  }
  if (max) {
    const maxDate = new Date(max);
    if (date > maxDate) {
      return say("dateBefore", { max });
    }
  }
  return null;
}

/**
 * Validates that a file's size does not exceed a maximum in megabytes.
 * Expects the value to be a `File` object or any object with a `size` property (in bytes).
 *
 * Schema usage: `{ type: "fileSize", maxMb: 10 }`
 *
 * @param value - A File object or `{ size: number }`.
 * @param maxMb - Maximum file size in megabytes.
 * @param say - The text for a message key: the rule's own `message`, else the engine's.
 * @since 1.0.0
 */
function validateFileSize(value: unknown, maxMb: number, say: Say): string | null {
  if (isEmpty(value)) return null;
  const file = value as { size?: number };
  if (file.size !== undefined) {
    const mb = file.size / (1024 * 1024);
    if (mb > maxMb) {
      return say("fileSize", { max: maxMb });
    }
  }
  return null;
}

/**
 * Validates that a file's MIME type matches one of the accepted patterns.
 * Supports exact types (`"application/pdf"`) and wildcards (`"image/*"`).
 * Expects the value to be a `File` object or any object with a `type` property.
 *
 * Schema usage: `{ type: "fileType", accept: ["image/*", "application/pdf"] }`
 *
 * @param value - A File object or `{ type: string }`.
 * @param accept - Array of accepted MIME types or wildcard patterns.
 * @param say - The text for a message key: the rule's own `message`, else the engine's.
 * @since 1.0.0
 */
function validateFileType(value: unknown, accept: string[], say: Say): string | null {
  if (isEmpty(value)) return null;
  const file = value as { type?: string; name?: string };
  if (file.type) {
    const matches = accept.some((pattern) => {
      if (pattern.endsWith("/*")) {
        // Wildcard: "image/*" matches "image/png"
        const prefix = pattern.slice(0, -1);
        return file.type!.startsWith(prefix);
      }
      return file.type === pattern;
    });
    if (!matches) {
      return say("fileType", { types: accept.join(", ") });
    }
  }
  return null;
}

/**
 * Validates that a numeric value is a whole number (no decimal part).
 * Non-numeric and empty values pass.
 *
 * Schema usage: `{ type: "integer" }`
 *
 * @param value - The field value (coerced to number via `Number()`).
 * @param say - The text for a message key: the rule's own `message`, else the engine's.
 * @since 1.4.0
 */
function validateInteger(value: unknown, say: Say): string | null {
  if (isEmpty(value)) return null;
  const num = Number(value);
  if (isNaN(num)) return null;
  if (!Number.isInteger(num)) {
    return say("integer");
  }
  return null;
}

/**
 * Validates that a numeric value is greater than zero.
 * Non-numeric and empty values pass.
 *
 * Schema usage: `{ type: "positiveNumber" }`
 *
 * @param value - The field value (coerced to number via `Number()`).
 * @param say - The text for a message key: the rule's own `message`, else the engine's.
 * @since 1.4.0
 */
function validatePositiveNumber(value: unknown, say: Say): string | null {
  if (isEmpty(value)) return null;
  const num = Number(value);
  if (isNaN(num)) return null;
  if (num <= 0) {
    return say("positiveNumber");
  }
  return null;
}

/**
 * Validates that a string contains only letters and digits (no spaces, no special characters).
 * Empty values pass.
 *
 * Schema usage: `{ type: "alphanumeric" }`
 *
 * @param value - The field value (coerced to string via `String()`).
 * @param say - The text for a message key: the rule's own `message`, else the engine's.
 * @since 1.4.0
 */
function validateAlphanumeric(value: unknown, say: Say): string | null {
  if (isEmpty(value)) return null;
  if (!/^[a-zA-Z0-9]+$/.test(String(value))) {
    return say("alphanumeric");
  }
  return null;
}

/**
 * Validates that a string contains only letters, numbers, and spaces (no special characters).
 * Empty values pass.
 *
 * Schema usage: `{ type: "noSpecialChars" }`
 *
 * @param value - The field value (coerced to string via `String()`).
 * @param say - The text for a message key: the rule's own `message`, else the engine's.
 * @since 1.4.0
 */
function validateNoSpecialChars(value: unknown, say: Say): string | null {
  if (isEmpty(value)) return null;
  if (!/^[a-zA-Z0-9\s]+$/.test(String(value))) {
    return say("noSpecialChars");
  }
  return null;
}

/**
 * Validates that an array has at least a minimum number of items.
 * Non-array and empty values pass.
 *
 * Schema usage: `{ type: "minItems", value: 1 }`
 *
 * @param value - The field value (expected to be an array).
 * @param min - The minimum number of items required.
 * @param say - The text for a message key: the rule's own `message`, else the engine's.
 * @since 1.4.0
 */
function validateMinItems(value: unknown, min: number, say: Say): string | null {
  if (isEmpty(value)) return null;
  if (!Array.isArray(value)) return null;
  if (value.length < min) {
    return say("minItems", { min });
  }
  return null;
}

/**
 * Validates that an array does not exceed a maximum number of items.
 * Non-array and empty values pass.
 *
 * Schema usage: `{ type: "maxItems", value: 5 }`
 *
 * @param value - The field value (expected to be an array).
 * @param max - The maximum number of items allowed.
 * @param say - The text for a message key: the rule's own `message`, else the engine's.
 * @since 1.4.0
 */
function validateMaxItems(value: unknown, max: number, say: Say): string | null {
  if (isEmpty(value)) return null;
  if (!Array.isArray(value)) return null;
  if (value.length > max) {
    return say("maxItems", { max });
  }
  return null;
}

/**
 * Compares a field's value to another field's value using the specified operator.
 * Useful for "confirm password", "end date after start date", etc.
 *
 * Schema usage: `{ type: "compareToField", fieldId: "password", operator: "eq" }`
 *
 * @param value - The current field's value.
 * @param fieldId - The ID of the field to compare against.
 * @param operator - Comparison operator: eq, neq, gt, gte, lt, lte.
 * @param allValues - All form values for cross-field lookup.
 * @param say - The text for a message key: the rule's own `message`, else the engine's.
 * @since 1.4.0
 */
function toComparable(val: unknown): number | string {
  if (typeof val === "number") return val;
  if (val instanceof Date) return val.getTime();
  if (typeof val === "string") {
    const trimmed = val.trim();
    if (trimmed !== "") {
      const num = Number(trimmed);
      if (!isNaN(num)) return num;
      const parsedDate = Date.parse(trimmed);
      if (!isNaN(parsedDate)) return parsedDate;
    }
    return val;
  }
  return Number(val);
}

function validateCompareToField(
  value: unknown,
  fieldId: string,
  operator: "eq" | "neq" | "gt" | "gte" | "lt" | "lte",
  allValues: Record<string, unknown>,
  say: Say,
): string | null {
  if (isEmpty(value)) return null;
  const otherValue = allValues[fieldId];

  const operatorLabels: Record<string, string> = {
    eq: "equal to",
    neq: "different from",
    gt: "greater than",
    gte: "greater than or equal to",
    lt: "less than",
    lte: "less than or equal to",
  };

  const a = toComparable(value);
  const b = toComparable(otherValue);

  let passes = false;
  switch (operator) {
    case "eq": passes = value === otherValue; break;
    case "neq": passes = value !== otherValue; break;
    case "gt": passes = a > b; break;
    case "gte": passes = a >= b; break;
    case "lt": passes = a < b; break;
    case "lte": passes = a <= b; break;
  }

  if (!passes) {
    return say("compareToField", { operator: operatorLabels[operator], op: operator, field: fieldId });
  }
  return null;
}
