import {
  displayValue,
  isDisplayType,
  isQuestionStep,
  type FormEngine,
  type FormState,
  type Question,
} from "@squaredr/fieldcraft";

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

export type StepStatus = "done" | "current" | "upcoming" | "skipped";

/** One section as a step of the respondent's journey. */
export type StepItem = {
  id: string;
  title?: string;
  status: StepStatus;
  /** True when the engine lets the respondent go there now. */
  canGo: boolean;
  /** Goes there through the engine's guard; false when refused. */
  go: () => boolean;
  /** Its text has not arrived yet (lean engine). */
  pending?: boolean;
};

export type StepList = {
  steps: StepItem[];
  /** One-based position of the current step among the steps not skipped. */
  current: number;
  total: number;
};

/**
 * The sections as steps, from the respondent's path: `done` (on the path),
 * `current`, `upcoming` (not reached), or `skipped` (reached once, but left
 * behind when an answer changed the route).
 */
export function stepList(engine: FormEngine, state: FormState): StepList {
  const schema = engine.getSchema();
  const conversational = modeOf(engine) === "conversational";
  const sectionOf = new Map<string, string>();
  for (const section of schema.sections) {
    for (const question of section.questions) sectionOf.set(question.id, section.id);
  }
  // Where the path enters each section: the step to go to for it.
  const entry = new Map<string, string>();
  for (const id of state.footprint) {
    const section = conversational ? sectionOf.get(id) : id;
    if (section && !entry.has(section)) entry.set(section, id);
  }
  const visible = new Set(state.visibleSectionIds);
  const visited = new Set(state.visitedSectionIds);
  const steps: StepItem[] = [];
  for (const section of schema.sections) {
    const onPath = entry.has(section.id);
    const shown = visible.has(section.id);
    if (!shown && !onPath && !visited.has(section.id)) continue;
    const status: StepStatus =
      section.id === state.currentSectionId
        ? "current"
        : !shown || (!onPath && visited.has(section.id))
          ? "skipped"
          : onPath
            ? "done"
            : "upcoming";
    const target = entry.get(section.id);
    const canGo = status === "done" && target !== undefined && engine.canGoToStep(target);
    steps.push({
      id: section.id,
      title: section.title,
      status,
      canGo,
      go: () => (target !== undefined ? engine.goToStep(target) : false),
    });
  }
  const counted = steps.filter((s) => s.status !== "skipped");
  return {
    steps,
    current: Math.max(1, counted.findIndex((s) => s.status === "current") + 1),
    total: counted.length,
  };
}

/** One answer on the review: the question and how the answer reads. */
export type ReviewAnswer = { id: string; label: string; value: string };

/** One section on the review, with Edit when the engine allows going back to it. */
export type ReviewSection = {
  id: string;
  title?: string;
  answers: ReviewAnswer[];
  canEdit: boolean;
  /** Goes to the section through the engine's guard. */
  edit: () => boolean;
};

/** Every visible section with the answers on the respondent's path, as the review shows them. */
export function reviewSections(engine: FormEngine, state: FormState): ReviewSection[] {
  const mode = modeOf(engine);
  const schema = engine.getSchema();
  const sectionOf = new Map<string, string>();
  for (const section of schema.sections) {
    for (const question of section.questions) sectionOf.set(question.id, section.id);
  }
  const entry = new Map<string, string>();
  for (const id of state.footprint) {
    const section = mode === "conversational" ? sectionOf.get(id) : id;
    if (section && !entry.has(section)) entry.set(section, id);
  }
  return state.visibleSectionIds.map((id) => {
    const section = schema.sections.find((s) => s.id === id)!;
    const answers = engine
      .getVisibleFields(id)
      .filter((field) => !isDisplayType(field.type) && field.type !== "hidden")
      .map((field) => ({ id: field.id, label: field.label, value: displayValue(state.activeValues[field.id], field) }));
    const target = mode === "classic" ? undefined : entry.get(id);
    return {
      id,
      title: section.title,
      answers,
      canEdit: mode === "classic" || (target !== undefined && engine.canGoToStep(target)),
      edit: () => (target !== undefined ? engine.goToStep(target) : mode === "classic"),
    };
  });
}
