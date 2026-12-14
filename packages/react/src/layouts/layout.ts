import type { CSSProperties } from "react";
import type { FormEngineTheme } from "@squaredr/fieldcraft";
import type { Placement } from "./placement";
import type { ChoiceKeys } from "../utils/choice-keys";
import type { Motion } from "../utils/motion";
import { warnLayoutFallback, warnLayoutKept } from "../utils/dev-warnings";

/**
 * How the form is framed on screen, separate from how it moves (the engine's
 * display mode). A plain object, so a preset can be spread and adjusted.
 *
 * Only values that are built are listed; the type grows as layouts land.
 */
export type Layout = {
  /**
   * The frame. `card`: each section a card (1.x). `page`: sections laid on
   * the page, separated by rules, full width. `focus`: one question at a
   * time, large, in the middle of the screen. `split`: a side panel (see
   * `aside`) with the fields beside it; on a phone the panel is a strip on top.
   * `stepper`: a rail of steps with their status, clickable where the
   * engine allows; on a phone, a strip that opens the list. `embed`: no
   * frame and no landmarks of its own, for a form inside another page.
   * `dialog`: fills its container and scrolls inside it, the header and
   * buttons pinned within the container (a modal, a drawer, a panel).
   */
  shell: "card" | "page" | "focus" | "split" | "stepper" | "embed" | "dialog";
  /** Where the display mode's progress goes: above the step, below it, or nowhere. */
  progress: "top" | "bottom" | "none";
  /**
   * `inline`: Back / Next / Submit under the step. `sticky`: the same, in a
   * bar that stays at the bottom of the screen while the form scrolls.
   * `responsive`: inline on wide screens, sticky on phones (768px and under).
   * `none`: bring your own.
   */
  navigation: "inline" | "sticky" | "responsive" | "none";
  /**
   * `pinned`: a bar fixed to the top of the screen with the form title and
   * progress (which then leaves the body). `chapters`: the same bar with
   * Back, "Part 2 of 4 · Section" and one bar segment per section; Back
   * leaves the footer. `none`: no header (1.x).
   */
  header: "none" | "pinned" | "chapters";
  /**
   * How fields fill the section's 12-column grid. `stack`: a full row each
   * unless the field asks for less (1.x). `auto`: by each type's natural size.
   */
  placement: Placement;
  /**
   * How sections present themselves, unless a section says otherwise
   * (`section.presentation`): `full` (title and description), `compact`
   * (title only, small) or `hidden` (no visible title; still announced).
   */
  sections: "full" | "compact" | "hidden";
  /**
   * Where labels sit: above their field (`top`), or beside it (`side`), for
   * one-column admin forms. Side labels go back on top when the form is too
   * narrow for them.
   */
  labels: "top" | "side";
  /** Spacing between fields and sections: `comfortable` (1.x) or `compact`. */
  density: "comfortable" | "compact";
  /**
   * How a choice field lays out its options, unless it says otherwise
   * (`config.layout`): `vertical`, one per line (1.x), or `horizontal`, in
   * rows that wrap.
   */
  choices: "vertical" | "horizontal";
  /**
   * Keys that pick a choice, shown on each option: `letters` (A, B, C),
   * `numbers` (1–9), your own list (`["q", "w", "e"]`), or `none`. On by
   * default only in conversational mode; set it to use it elsewhere.
   */
  keys: ChoiceKeys;
  /**
   * How each step comes in: `slide`, `fade`, `rise`, `none`, a name your CSS
   * styles (`.fc-step[data-motion="zoom"]`), or `{ enter, first, stagger,
   * duration, distance }`. Under reduced motion ours only fade.
   */
  motion: Motion;
  /**
   * The `split` side panel: `both` (the section's intro over the journey),
   * `intro`, `journey`, or `none`. Classic mode, with every section on
   * screen, shows the journey as links.
   */
  aside: "both" | "intro" | "journey" | "none";
  /**
   * While a step's text or field code loads, the step is drawn as a skeleton.
   * `animation`: `shimmer` (default), `pulse`, `none`, or a name your CSS
   * styles (`[data-loading-animation="name"] .fc-skeleton`). `delay`: a CSS
   * time before it shows, so quick loads never flash (default `150ms`).
   * `minDuration`: once shown, the least time it stays, so it never blinks
   * on and straight off (default `400ms`).
   */
  loading?: { animation?: string; delay?: string; minDuration?: string };
  /** The form's widest (a CSS length). Unset: it fills its container. */
  maxWidth?: string;
  /** Where a form narrower than its container sits. Default `left`. */
  align?: "left" | "center";
};

export type LayoutName = keyof typeof layouts;

export const layouts = {
  card: {
    shell: "card",
    progress: "top",
    navigation: "responsive",
    header: "none",
    placement: "stack",
    sections: "full",
    labels: "top",
    density: "comfortable",
    choices: "vertical",
    keys: "none",
    motion: "slide",
    aside: "none",
  },
  /** Dense data entry on one wide screen: admin edits, settings, back-office entry. */
  spread: {
    shell: "page",
    progress: "none",
    navigation: "sticky",
    header: "none",
    placement: "auto",
    sections: "compact",
    labels: "top",
    density: "compact",
    choices: "horizontal",
    keys: "none",
    motion: "slide",
    aside: "none",
    // Four columns of fields is the most that reads well; wider only stretches them.
    maxWidth: "1920px",
  },
  /** An app screen: pinned header and footer, the form in a centred column (L3). */
  "app-shell": {
    shell: "page",
    progress: "top",
    navigation: "sticky",
    header: "pinned",
    placement: "stack",
    sections: "full",
    labels: "top",
    density: "comfortable",
    choices: "vertical",
    keys: "none",
    motion: "slide",
    aside: "none",
    maxWidth: "40rem",
    align: "center",
  },
  /** One question at a time, large and centred: intake, onboarding, quizzes (L4). */
  focus: {
    shell: "focus",
    progress: "none",
    navigation: "sticky",
    header: "chapters",
    placement: "stack",
    sections: "hidden",
    labels: "top",
    density: "comfortable",
    choices: "vertical",
    keys: "letters",
    motion: "slide",
    aside: "none",
    maxWidth: "40rem",
    align: "center",
  },
  /** A side panel with the section's intro and the journey: onboarding, long intakes (L5). */
  split: {
    shell: "split",
    progress: "none",
    navigation: "responsive",
    header: "none",
    placement: "stack",
    sections: "hidden",
    labels: "top",
    density: "comfortable",
    choices: "vertical",
    keys: "none",
    motion: "slide",
    aside: "both",
  },
  /** A rail of steps with their status, from the respondent's path: claims, KYC, long journeys (L5). */
  stepper: {
    shell: "stepper",
    progress: "none",
    navigation: "responsive",
    header: "none",
    placement: "stack",
    sections: "full",
    labels: "top",
    density: "comfortable",
    choices: "vertical",
    keys: "none",
    motion: "slide",
    aside: "none",
  },
  /** No frame of its own, for a form inside someone else's page or widget (L6). */
  embed: {
    shell: "embed",
    progress: "none",
    navigation: "inline",
    header: "none",
    placement: "stack",
    sections: "full",
    labels: "top",
    density: "comfortable",
    choices: "vertical",
    keys: "none",
    motion: "slide",
    aside: "none",
  },
  /** Inside a modal or drawer: header and buttons pinned within it, the fields scrolling between (L6). */
  dialog: {
    shell: "dialog",
    progress: "top",
    navigation: "sticky",
    header: "pinned",
    placement: "stack",
    sections: "full",
    labels: "top",
    density: "comfortable",
    choices: "vertical",
    keys: "none",
    motion: "slide",
    aside: "none",
  },
} as const satisfies Record<string, Layout>;

/** What `<FormRenderer layout>` accepts: a preset's name, or any part of a layout (the rest from `card`). */
export type LayoutInput = LayoutName | Partial<Layout>;

/** The 1.x `theme.layout` settings, as layout values. Unset ones stay unset. */
function fromTheme(theme: FormEngineTheme["layout"]): Partial<Layout> {
  const values: Partial<Layout> = {
    progress: theme?.progressPosition,
    maxWidth: theme?.maxWidth,
    align: theme?.alignment,
  };
  return Object.fromEntries(Object.entries(values).filter(([, v]) => v !== undefined));
}

/**
 * The layout to draw with: the preset, then the theme's `layout` settings,
 * then an explicit layout object. Older switches still win when they turn
 * something off: `hideNavigation` and `settings.showProgress: false`.
 */
export function resolveLayout(
  input: LayoutInput | undefined,
  context: {
    theme?: FormEngineTheme["layout"];
    hideNavigation?: boolean;
    showProgress?: boolean;
    displayMode?: string;
  },
): Layout {
  const preset: Layout = typeof input === "string" ? layouts[input] : layouts.card;
  const explicit = typeof input === "object" ? input : {};
  const named = typeof input === "string" ? input : "your layout";
  let chosen: Layout = { ...preset, ...fromTheme(context.theme), ...explicit };
  // A preset that does not suit the display mode is corrected; a layout the
  // developer spelled out is kept, with a warning.
  const misfit =
    (context.displayMode === "conversational" && chosen.shell === "page" && chosen.placement === "auto") ||
    (context.displayMode === "classic" && chosen.shell === "focus");
  if (misfit && context.displayMode) {
    const natural = context.displayMode === "classic" ? 'use "card" or "spread"' : 'use "focus" or "card"';
    if (typeof input === "object") {
      warnLayoutKept(context.displayMode, natural);
    } else {
      warnLayoutFallback(named, context.displayMode, natural);
      chosen = { ...layouts.card, ...fromTheme(context.theme) };
    }
  }
  return {
    ...chosen,
    // Letter keys default to conversational, where one question is on screen.
    keys: context.displayMode === "conversational" || explicit.keys ? chosen.keys : "none",
    progress: context.showProgress === false ? "none" : chosen.progress,
    navigation: context.hideNavigation ? "none" : chosen.navigation,
  };
}

/** The form element's inline style for a layout; none when it fills its container. */
export function frameStyle(layout: Layout): CSSProperties | undefined {
  if (!layout.maxWidth) {
    return undefined;
  }
  // --fc-frame-width lets the pinned header and footer line up with the form.
  const width = { maxWidth: layout.maxWidth, "--fc-frame-width": layout.maxWidth } as CSSProperties;
  return layout.align === "center" ? { ...width, marginLeft: "auto", marginRight: "auto" } : width;
}
