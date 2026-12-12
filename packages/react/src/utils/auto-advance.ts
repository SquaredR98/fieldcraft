/** Field types that move on by themselves once answered, in conversational mode. */
export const defaultAutoAdvanceTypes: readonly string[] = [
  "single_select",
  "boolean",
  "rating",
  "nps",
  "opinion_scale",
  "likert",
  "dropdown",
  "country_select",
];

/** `true` (the default), `false`, or the wait in milliseconds and the types that move on. */
export type AutoAdvance = boolean | { delay?: number; types?: readonly string[] };

/** The settings to use, or `null` when auto-advance is off. */
export function resolveAutoAdvance(input: AutoAdvance | undefined): { delay: number; types: readonly string[] } | null {
  if (input === false) {
    return null;
  }
  const custom = typeof input === "object" ? input : {};
  return { delay: custom.delay ?? 350, types: custom.types ?? defaultAutoAdvanceTypes };
}
