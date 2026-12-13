import { createContext, useContext, type ComponentType, type ReactNode } from "react";
import type { FormState } from "@squaredr/fieldcraft";
import type { Chapters, StepNavigation, StepProgress } from "../utils/steps";
import type { MotionStyle } from "../utils/motion";

/** What a `Header` slot gets: the same state the built-in headers draw. */
export type HeaderSlotProps = {
  /** Which header the layout asks for: `pinned` (app-shell) or `chapters` (focus). */
  kind: "pinned" | "chapters";
  title: string;
  /** `null` in classic mode, which has no steps. */
  progress: StepProgress | null;
  chapters: Chapters;
  navigation: StepNavigation;
  backLabel: string;
};

/**
 * What a `Navigation` slot gets. Render the forward control as
 * `type="submit"`: the form then advances, or submits on the last step,
 * with your `onSubmit` and error handling.
 */
export type NavigationSlotProps = {
  navigation: StepNavigation;
  labels: { back: string; next: string; submit: string; submitting: string };
  /** False when Back lives elsewhere (the `focus` header) or the schema hides it. */
  showBack: boolean;
  /** Our positioning class (the sticky bar), to put on your outer element. */
  className?: string;
};

/** What a `ChoiceKey` slot gets, for each keyed option. */
export type ChoiceKeySlotProps = { label: string; index: number; selected: boolean };

/** What a `Notice` slot gets: a field's non-blocking messages, once it is touched. */
export type NoticeSlotProps = { fieldId: string; notices: FormState["notices"][string] };

/**
 * What a `StepTransition` slot gets, wrapped around each step. It owns the
 * animation, including any exit: key your own element by `stepId`.
 */
export type StepTransitionSlotProps = {
  stepId: string | null;
  direction: "forward" | "back" | null;
  isFirst: boolean;
  /** `section`, `question`, or `presentation` (a step that asks nothing). */
  kind: "question" | "presentation" | "section" | null;
  /** The layout's style for this entrance; `none` when nothing should move. */
  motion: MotionStyle;
  /** True when the person's system asks for less motion. */
  reducedMotion: boolean;
  children: ReactNode;
};

/** What an `Aside` slot gets: the `split` layout's side panel. */
export type AsideSlotProps = {
  /** What the layout asks the panel to show. */
  show: "both" | "intro" | "journey";
  /** The current section's title and description; absent in classic mode. */
  intro?: { title?: string; description?: string };
  chapters: Chapters;
  displayMode: "classic" | "stepped" | "conversational";
};

/** The pieces of UI around the fields that you can replace. */
export type Slots = {
  Header: ComponentType<HeaderSlotProps>;
  Navigation: ComponentType<NavigationSlotProps>;
  ChoiceKey: ComponentType<ChoiceKeySlotProps>;
  Notice: ComponentType<NoticeSlotProps>;
  StepTransition: ComponentType<StepTransitionSlotProps>;
  Aside: ComponentType<AsideSlotProps>;
};

const SlotsContext = createContext<Partial<Slots>>({});

export function SlotsProvider({ slots, children }: { slots?: Partial<Slots>; children: ReactNode }) {
  return <SlotsContext.Provider value={slots ?? {}}>{children}</SlotsContext.Provider>;
}

/** The slots the nearest form was given; unset ones are ours. */
export function useSlots(): Partial<Slots> {
  return useContext(SlotsContext);
}
