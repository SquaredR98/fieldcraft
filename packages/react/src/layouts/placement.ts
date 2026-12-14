import type { Question } from "@squaredr/fieldcraft";

/** `stack`: a full row unless a field asks otherwise (1.x). `auto`: natural sizes fill rows. */
export type Placement = "stack" | "auto";

const GRID = 12;

/** Field types that need a full row when nothing says otherwise. */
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
  // Display types present a block of content, never a field in a row.
  "section_header",
  "info_block",
  "rich-text",
  "image",
  "video",
  "divider",
  "spacer",
  "page_break",
  "welcome-screen",
  "thank-you-screen",
]);

/**
 * Under `auto`, a wide type takes a full row; every other type takes one
 * responsive column, whose width the stylesheet sets from the form's width
 * (1 to 4 per row), so rows fill and columns line up.
 */
/** Field types made of three inputs in a row: three responsive columns. */
const TRIPLE = new Set(["legal_name"]);

function naturalSpan(type: string): number | "auto" | "auto-3" {
  if (TRIPLE.has(type)) {
    return "auto-3";
  }
  return WIDE.has(type) ? GRID : "auto";
}

const WIDTH_SPAN: Record<string, number> = { full: 12, half: 6, third: 4 };

/**
 * Columns a field takes on the section's 12-column grid: `span`, then
 * `width`, then 1.x `columns` (12 / N), then the natural size under `auto`
 * (`"auto"`: one responsive column), otherwise a full row.
 */
export function spanOf(field: Question, placement: Placement): number | "auto" | "auto-3" {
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
  if (span === "auto") {
    style["--fc-span"] = "var(--fc-auto-span)";
  } else if (span === "auto-3") {
    style["--fc-span"] = "min(12, calc(var(--fc-auto-span) * 3))";
  } else if (span !== GRID) {
    style["--fc-span"] = String(span);
  }
  if (field.layout?.newRow) {
    style["--fc-start"] = "1";
  }
  return style;
}
