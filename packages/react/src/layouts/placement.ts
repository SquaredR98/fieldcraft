import type { Question } from "@squaredr/fieldcraft";

/** `stack`: a full row unless a field asks otherwise (1.x). `auto`: natural sizes fill rows. */
export type Placement = "stack" | "auto";

const GRID = 12;

/** How much room a field type needs when nothing says otherwise. */
const COMPACT = new Set(["number", "date", "time", "phone", "boolean", "rating", "country_select"]);
const WIDE = new Set([
  "long_text",
  "file_upload",
  "image_capture",
  "address",
  "payment",
  "signature",
  "matrix",
  "repeater",
  "multi_select",
  "nps",
  "likert",
  "ranking",
  "consent",
  "appointment",
  "date_range",
]);

function naturalSpan(type: string): number {
  if (COMPACT.has(type)) {
    return 3;
  }
  return WIDE.has(type) ? GRID : 4;
}

const WIDTH_SPAN: Record<string, number> = { full: 12, half: 6, third: 4 };

/**
 * Columns a field takes on the section's 12-column grid: `span`, then
 * `width`, then 1.x `columns` (12 / N), then the natural size under `auto`,
 * otherwise a full row.
 */
export function spanOf(field: Question, placement: Placement): number {
  const layout = field.layout;
  if (layout?.span) {
    return layout.span;
  }
  if (layout?.width) {
    return WIDTH_SPAN[layout.width] ?? GRID;
  }
  if (layout?.columns && layout.columns > 1) {
    return Math.max(1, Math.floor(GRID / layout.columns));
  }
  return placement === "auto" ? naturalSpan(field.type) : GRID;
}

/** Fields in the order they are drawn: ascending `layout.order`, ties in schema order. */
export function inDrawOrder(fields: Question[]): Question[] {
  return fields
    .map((field, index) => ({ field, index }))
    .sort((a, b) => (a.field.layout?.order ?? 0) - (b.field.layout?.order ?? 0) || a.index - b.index)
    .map(({ field }) => field);
}

/** The grid variables a field's wrapper carries; none for a plain full row. */
export function placementStyle(field: Question, placement: Placement): Record<string, string> {
  const style: Record<string, string> = {};
  const span = spanOf(field, placement);
  if (span !== GRID) {
    style["--fc-span"] = String(span);
  }
  if (field.layout?.newRow) {
    style["--fc-start"] = "1";
  }
  return style;
}
