import type { Question } from "@squaredr/fieldcraft";

/** The outline a field draws while it loads. */
export type SkeletonShape =
  | "input"
  | "area"
  | "options"
  | "scale"
  | "bar"
  | "drop"
  | "stack"
  | "row"
  | "grid"
  | "check"
  | "block"
  | "lines"
  | "title"
  | "media"
  | "screen"
  | "none";

const SHAPES: Record<string, SkeletonShape> = {
  long_text: "area",
  single_select: "options",
  multi_select: "options",
  ranking: "options",
  boolean: "options",
  scoring: "options",
  rating: "scale",
  nps: "scale",
  opinion_scale: "scale",
  likert: "scale",
  slider: "bar",
  file_upload: "drop",
  image_capture: "drop",
  signature: "drop",
  address: "stack",
  payment: "stack",
  repeater: "stack",
  legal_name: "row",
  date_range: "row",
  matrix: "grid",
  appointment: "grid",
  consent: "check",
  info_block: "block",
  "rich-text": "lines",
  section_header: "title",
  image: "media",
  video: "media",
  "welcome-screen": "screen",
  "thank-you-screen": "screen",
  divider: "none",
  spacer: "none",
  page_break: "none",
  hidden: "none",
};

export function skeletonShape(type: string): SkeletonShape {
  return SHAPES[type] ?? "input";
}

/** How many option rows or scale points a field shows. */
export function skeletonCount(field: Question): number {
  const config = field.config as { min?: number; max?: number } | undefined;
  if (field.type === "boolean") return 2;
  if (field.type === "nps") return 11;
  if (field.type === "rating") return Math.min(config?.max ?? 5, 10);
  if (field.type === "opinion_scale") return Math.min((config?.max ?? 5) - (config?.min ?? 1) + 1, 11);
  return Math.min(field.options?.length || 3, 8);
}
