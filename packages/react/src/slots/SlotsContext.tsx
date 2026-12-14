import { createContext, useContext, type ComponentType, type ReactNode } from "react";
import type { FormState, Question } from "@squaredr/fieldcraft";
import type { SkeletonShape } from "../utils/skeleton-shape";
import type { Chapters, ReviewSection, StepList, StepNavigation, StepProgress } from "../utils/steps";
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

/** What a `Loading` slot gets: in place of the skeleton and the failure notice. */
export type LoadingSlotProps = {
  status: "loading" | "error";
  /** `content`: the step's text (lean engine); `fields`: field components' code. */
  reason: "content" | "fields";
  retry: () => void;
  /** The fields of the step on screen, so a custom skeleton can take their shape. */
  fields: { id: string; type: string; width?: string }[];
  displayMode: "classic" | "stepped" | "conversational";
};

/** What a `FieldSkeleton` slot gets: one field while it loads. */
export type FieldSkeletonSlotProps = { field: Question; shape: SkeletonShape };

/** What a `Stepper` slot gets: the `stepper` layout's rail. */
export type StepperSlotProps = StepList & {
  displayMode: "classic" | "stepped" | "conversational";
  /** The review step is open (settings.review): every step is done. */
  reviewing?: boolean;
};

/** What a `Review` slot gets: the summary on the review step (its buttons stay). */
export type ReviewSlotProps = {
  sections: ReviewSection[];
  /** Goes back to a section to change it; its button then leads back to the review. */
  onEdit: (section: ReviewSection) => void;
};

/** The pieces of UI around the fields that you can replace. */
export type Slots = {
  Header: ComponentType<HeaderSlotProps>;
  Navigation: ComponentType<NavigationSlotProps>;
  ChoiceKey: ComponentType<ChoiceKeySlotProps>;
  Notice: ComponentType<NoticeSlotProps>;
  StepTransition: ComponentType<StepTransitionSlotProps>;
  Aside: ComponentType<AsideSlotProps>;
  Loading: ComponentType<LoadingSlotProps>;
  FieldSkeleton: ComponentType<FieldSkeletonSlotProps>;
  Stepper: ComponentType<StepperSlotProps>;
  Review: ComponentType<ReviewSlotProps>;
};

const SlotsContext = createContext<Partial<Slots>>({});

export function SlotsProvider({ slots, children }: { slots?: Partial<Slots>; children: ReactNode }) {
  return <SlotsContext.Provider value={slots ?? {}}>{children}</SlotsContext.Provider>;
}

/** The slots the nearest form was given; unset ones are ours. */
export function useSlots(): Partial<Slots> {
  return useContext(SlotsContext);
}
