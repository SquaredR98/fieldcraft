import { escapeHtml, escapeMarkdown, type Question } from "@squaredr/fieldcraft";
import type { Fill } from "../interpolation/InterpolationContext";

type Format = "plain" | "markdown" | "html" | undefined;

const escapeFor = (format: Format) =>
  format === "markdown" ? escapeMarkdown : format === "html" ? escapeHtml : undefined;

function fillDeep(value: unknown, fill: Fill, format: Format): unknown {
  if (typeof value === "string") {
    return value.includes("{{") ? fill(value, { escape: escapeFor(format) }) : value;
  }
  if (Array.isArray(value)) {
    const next = value.map((item) => fillDeep(item, fill, format));
    return next.some((item, i) => item !== value[i]) ? next : value;
  }
  if (value && typeof value === "object") {
    const entries = Object.entries(value).map(([key, item]) => [key, fillDeep(item, fill, format)] as const);
    const changed = entries.some(([key, item]) => item !== (value as Record<string, unknown>)[key]);
    return changed ? Object.fromEntries(entries) : value;
  }
  return value;
}

/**
 * The field with `{{field}}` filled in: label, help text, placeholder and
 * every text in `config`, each value escaped for its text's format. The same
 * object when there is nothing to fill.
 */
export function interpolateField(field: Question, fill: Fill): Question {
  const config = field.config as { format?: Format; contentFormat?: Format } | undefined;
  const label = fillDeep(field.label, fill, field.labelFormat) as string;
  const helpText = fillDeep(field.helpText, fill, field.helpTextFormat) as string | undefined;
  const placeholder = fillDeep(field.placeholder, fill, "plain") as string | undefined;
  const filledConfig = fillDeep(field.config, fill, config?.contentFormat ?? config?.format);
  if (
    label === field.label &&
    helpText === field.helpText &&
    placeholder === field.placeholder &&
    filledConfig === field.config
  ) {
    return field;
  }
  return { ...field, label, helpText, placeholder, config: filledConfig as Question["config"] };
}
