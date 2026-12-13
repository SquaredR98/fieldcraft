import type { Question } from "../types/schema";

/** `{{field}}` or `{{field|fallback}}`, spaces allowed inside the braces. */
const REF = /\{\{\s*([A-Za-z0-9_-]+)\s*(?:\|([^}]*))?\}\}/g;

/** Turns a value into text your way; `undefined` keeps ours. */
export type FormatValue = (value: unknown, field: Question) => string | undefined;

export type InterpolateOptions = {
  /** Applied to each inserted value, never to the authored text: `escapeMarkdown`, `escapeHtml`. */
  escape?: (text: string) => string;
};

/** The field ids a text names, once each, in order. */
export function textRefs(text: string): string[] {
  const ids: string[] = [];
  for (const match of text.matchAll(REF)) {
    if (!ids.includes(match[1])) {
      ids.push(match[1]);
    }
  }
  return ids;
}

/** For a value going into Markdown: its markup characters become plain text. */
export function escapeMarkdown(text: string): string {
  return text.replace(/[\\`*_[\]()<>~|#]/g, "\\$&");
}

/** For a value going into HTML. */
export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function optionLabel(field: Question, value: unknown): string | undefined {
  return field.options?.find((option) => String(option.value) === String(value))?.label;
}

/** An answer as the respondent would read it: option labels, not stored values. */
export function displayValue(value: unknown, field: Question): string {
  if (value === undefined || value === null || value === "") {
    return "";
  }
  if (Array.isArray(value)) {
    return value.map((item) => displayValue(item, field)).filter(Boolean).join(", ");
  }
  if (typeof value === "boolean") {
    const config = field.config as { trueLabel?: string; falseLabel?: string } | undefined;
    const label = optionLabel(field, value);
    return label ?? (value ? (config?.trueLabel ?? "Yes") : (config?.falseLabel ?? "No"));
  }
  if (typeof value === "object") {
    return Object.values(value as Record<string, unknown>)
      .filter((part) => part !== undefined && part !== null && part !== "" && typeof part !== "object")
      .map(String)
      .join(", ");
  }
  return optionLabel(field, value) ?? String(value);
}

/**
 * Fills in `{{field}}` from `values` (pass the visible answers only). An
 * unknown, unanswered or empty field gives its fallback, or nothing.
 */
export function interpolate(
  text: string,
  values: Record<string, unknown>,
  fields: ReadonlyMap<string, Question>,
  options: InterpolateOptions & { formatValue?: FormatValue } = {},
): string {
  if (!text.includes("{{")) {
    return text;
  }
  return text.replace(REF, (_whole, id: string, fallback?: string) => {
    const field = fields.get(id);
    const value = values[id];
    const empty = value === undefined || value === null || value === "";
    const shown =
      field === undefined || empty
        ? ""
        : (options.formatValue?.(value, field) ?? displayValue(value, field));
    if (shown === "") {
      return (fallback ?? "").trim();
    }
    return options.escape ? options.escape(shown) : shown;
  });
}
