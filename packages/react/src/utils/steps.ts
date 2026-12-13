import { isQuestionStep, type FormEngine, type FormState, type Question } from "@squaredr/fieldcraft";

/** Where the respondent is: questions in conversational mode, sections in stepped. */
export type StepProgress = {
  unit: "question" | "section";
  /** One-based. */
  current: number;
  total: number;
  percent: number;
};

export type ChapterState = "done" | "current" | "upcoming";

/** The sections as chapters: the current one, its title, and every visible one marked. */
export type Chapters = {
  current: number;
  total: number;
  title?: string;
  /** `pending`: its text has not arrived yet (lean engine). */
  sections: { id: string; title?: string; state: ChapterState; pending?: boolean }[];
};

/** Back and forward for the display mode, as the built-in buttons use them. */
export type StepNavigation = {
  canGoBack: boolean;
  canGoForward: boolean;
  /** On the last step forward means submit. */
  isLast: boolean;
  isSubmitting: boolean;
  back: () => boolean;
  /** Moves forward a step; does not submit (a submit button inside the form does). */
  next: () => boolean;
};

const modeOf = (engine: FormEngine) => engine.getSchema().settings?.displayMode ?? "stepped";

export function stepProgress(engine: FormEngine, state: FormState): StepProgress | null {
  const mode = modeOf(engine);
  if (mode === "conversational") {
    return {
      unit: "question",
      current: state.currentQuestionIndex + 1,
      total: state.totalVisibleQuestions,
      percent: state.questionProgressPercent,
    };
  }
  if (mode === "stepped") {
    return {
      unit: "section",
      current: state.currentSectionIndex + 1,
      total: state.totalVisibleSections,
      percent: state.progressPercent,
    };
  }
  return null;
}

export function chapters(engine: FormEngine, state: FormState): Chapters {
  const titles = new Map(engine.getSchema().sections.map((s) => [s.id, s.title]));
  const index = state.currentSectionIndex;
  return {
    current: index + 1,
    total: state.totalVisibleSections,
    title: titles.get(state.currentSectionId),
    sections: state.visibleSectionIds.map((id, i) => ({
      id,
      title: titles.get(id),
      state: i < index ? "done" : i === index ? "current" : "upcoming",
    })),
  };
}

export function stepNavigation(engine: FormEngine, state: FormState): StepNavigation {
  const mode = modeOf(engine);
  if (mode === "classic") {
    // One screen: nothing to go back to, and forward is submit.
    return {
      canGoBack: false,
      canGoForward: true,
      isLast: true,
      isSubmitting: state.isSubmitting,
      back: () => false,
      next: () => false,
    };
  }
  const conversational = mode === "conversational";
  const showBack = engine.getSchema().settings?.navigation?.showBack !== false;
  return conversational
    ? {
        canGoBack: state.canGoPrevQuestion,
        canGoForward: state.canGoNextQuestion,
        isLast: !state.canGoNextQuestion,
        isSubmitting: state.isSubmitting,
        back: () => engine.prevQuestion(),
        next: () => engine.nextQuestion(),
      }
    : {
        canGoBack: showBack && state.canGoPrev,
        canGoForward: state.canGoNext,
        isLast: state.currentSectionIndex >= state.totalVisibleSections - 1,
        isSubmitting: state.isSubmitting,
        back: () => engine.prevSection(),
        next: () => engine.nextSection(),
      };
}

/**
 * The display fields shown with a conversational step: those just before it
 * that are not steps themselves, and, on a section's last step, those after.
 */
export function stepCompanions(
  fields: readonly Question[],
  stepId: string,
): { before: Question[]; after: Question[] } {
  const at = fields.findIndex((f) => f.id === stepId);
  if (at < 0) {
    return { before: [], after: [] };
  }
  let start = at;
  while (start > 0 && !isQuestionStep(fields[start - 1])) {
    start--;
  }
  const rest = fields.slice(at + 1);
  return { before: fields.slice(start, at), after: rest.some(isQuestionStep) ? [] : rest };
}
