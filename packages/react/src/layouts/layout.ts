/**
 * How the form is framed on screen, separate from how it moves (the engine's
 * display mode). A plain object, so a preset can be spread and adjusted.
 *
 * Only values that are built are listed; the type grows as layouts land.
 */
export type Layout = {
  /** The frame. `card`: the 1.x layout. */
  shell: "card";
  /** `auto`: the display mode's own progress. `none`: no progress. */
  progress: "auto" | "none";
  /** `inline`: Back / Next / Submit under the step. `none`: bring your own. */
  navigation: "inline" | "none";
};

export type LayoutName = keyof typeof layouts;

export const layouts = {
  card: { shell: "card", progress: "auto", navigation: "inline" },
} as const satisfies Record<string, Layout>;

/** What `<FormRenderer layout>` accepts: a preset's name, or any part of a layout (the rest from `card`). */
export type LayoutInput = LayoutName | Partial<Layout>;

/**
 * The layout to draw with. Older settings still work and win when they turn
 * something off: `hideNavigation` and `settings.showProgress: false`.
 */
export function resolveLayout(
  input: LayoutInput | undefined,
  legacy: { hideNavigation?: boolean; showProgress?: boolean },
): Layout {
  const chosen: Layout =
    typeof input === "string" ? layouts[input] : { ...layouts.card, ...input };
  return {
    ...chosen,
    progress: legacy.showProgress === false ? "none" : chosen.progress,
    navigation: legacy.hideNavigation ? "none" : chosen.navigation,
  };
}
