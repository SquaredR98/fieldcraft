import type { FormEngineSchema, Question, Section } from "../types/schema";
import { evaluate } from "./condition-evaluator";
import { isQuestionStep } from "./next-candidates";

export type NavigationState = {
  currentSectionId: string;
  currentSectionIndex: number;
  visibleSectionIds: string[];
  visitedSectionIds: string[];
  canGoNext: boolean;
  canGoPrev: boolean;
  totalVisibleSections: number;
  progressPercent: number;
};

/** A visible input question with its parent section context. */
export type VisibleQuestion = {
  question: Question;
  sectionId: string;
  globalIndex: number;
};

/**
 * Creates a navigation manager that handles section navigation and jump logic.
 */
export function createNavigation(schema: FormEngineSchema) {
  let visitedSectionIds: string[] = [];

  const questionIndex = new Map<string, { question: Question; section: Section }>();
  for (const section of schema.sections) {
    for (const question of section.questions) questionIndex.set(question.id, { question, section });
  }

  /** Same rule as getVisibleQuestions(), for one question, without scanning the form. */
  function isVisibleInput(questionId: string, values: Record<string, unknown>): boolean {
    const entry = questionIndex.get(questionId);
    if (!entry || !isQuestionStep(entry.question)) return false;
    if (entry.section.showIf && !evaluate(entry.section.showIf, values)) return false;
    return !entry.question.showIf || evaluate(entry.question.showIf, values);
  }

  /**
   * Get all currently visible section IDs based on their showIf conditions.
   */
  function getVisibleSectionIds(values: Record<string, unknown>): string[] {
    return schema.sections
      .filter((section) => !section.showIf || evaluate(section.showIf, values))
      .map((section) => section.id);
  }

  /**
   * Get visible sections as full Section objects.
   */
  function getVisibleSections(values: Record<string, unknown>): Section[] {
    return schema.sections.filter(
      (section) => !section.showIf || evaluate(section.showIf, values),
    );
  }

  /**
   * Compute the full navigation state for a given section and values.
   */
  function computeState(
    currentSectionId: string,
    values: Record<string, unknown>,
  ): NavigationState {
    const visibleIds = getVisibleSectionIds(values);
    const currentIndex = visibleIds.indexOf(currentSectionId);

    // If current section is no longer visible, snap to first visible
    const effectiveIndex = currentIndex >= 0 ? currentIndex : 0;
    const effectiveId = visibleIds[effectiveIndex] ?? schema.sections[0]?.id ?? "";

    const total = visibleIds.length;
    // Progress is step-based: synced with the step counter (currentStep / totalSteps)
    const progressPercent = total > 0 ? Math.round(((effectiveIndex + 1) / total) * 100) : 0;

    return {
      currentSectionId: effectiveId,
      currentSectionIndex: effectiveIndex,
      visibleSectionIds: visibleIds,
      visitedSectionIds: [...visitedSectionIds],
      canGoNext: effectiveIndex < total - 1,
      canGoPrev: effectiveIndex > 0,
      totalVisibleSections: total,
      progressPercent: Math.min(progressPercent, 100),
    };
  }

  /**
   * Resolve the next section ID after the current section,
   * taking jump logic into account.
   */
  function resolveNextSectionId(
    currentSectionId: string,
    values: Record<string, unknown>,
  ): string | null {
    const currentSection = schema.sections.find((s) => s.id === currentSectionId);
    if (!currentSection) return null;

    const visibleIds = getVisibleSectionIds(values);

    // Check jump rules
    if (currentSection.onExit) {
      for (const rule of currentSection.onExit.rules) {
        if (evaluate(rule.condition, values)) {
          if (visibleIds.includes(rule.jumpTo)) {
            return rule.jumpTo;
          }
        }
      }
      // Use default if no rule matched or matched rule target was hidden
      if (currentSection.onExit.default && visibleIds.includes(currentSection.onExit.default)) {
        return currentSection.onExit.default;
      }
    }

    // No jump logic — go to next visible section
    const currentIndex = visibleIds.indexOf(currentSectionId);
    if (currentIndex >= 0 && currentIndex < visibleIds.length - 1) {
      return visibleIds[currentIndex + 1];
    }

    return null; // Already at last section
  }

  /**
   * Get the previous section ID (from visited history, not just sequential).
   */
  function resolvePrevSectionId(
    currentSectionId: string,
    values: Record<string, unknown>,
  ): string | null {
    // First try visited history (respects jump logic path)
    const visibleVisited = visitedSectionIds.filter((id) => {
      const visibleIds = getVisibleSectionIds(values);
      return visibleIds.includes(id);
    });

    const currentVisitedIndex = visibleVisited.lastIndexOf(currentSectionId);
    if (currentVisitedIndex > 0) {
      return visibleVisited[currentVisitedIndex - 1];
    }

    // Fallback: previous in visible order
    const visibleIds = getVisibleSectionIds(values);
    const currentIndex = visibleIds.indexOf(currentSectionId);
    if (currentIndex > 0) {
      return visibleIds[currentIndex - 1];
    }

    return null;
  }

  /**
   * Mark a section as visited.
   */
  function markVisited(sectionId: string): void {
    if (!visitedSectionIds.includes(sectionId)) {
      visitedSectionIds.push(sectionId);
    }
  }

  /**
   * Restore visited state (e.g., from a loaded draft).
   */
  function restoreVisited(ids: string[]): void {
    visitedSectionIds = [...ids];
  }

  /**
   * Get the initial section ID (first visible section).
   */
  function getInitialSectionId(values: Record<string, unknown>): string {
    const visibleIds = getVisibleSectionIds(values);
    return visibleIds[0] ?? schema.sections[0]?.id ?? "";
  }

  // ── Question-level navigation (for conversational mode) ──

  /**
   * Get all visible input questions across all visible sections,
   * in schema order, excluding structural fields and hidden questions.
   */
  function getVisibleQuestions(values: Record<string, unknown>): VisibleQuestion[] {
    const visibleSections = getVisibleSections(values);
    const result: VisibleQuestion[] = [];
    let globalIndex = 0;

    for (const section of visibleSections) {
      for (const question of section.questions) {
        if (!isQuestionStep(question)) continue;
        if (question.showIf && !evaluate(question.showIf, values)) continue;
        result.push({ question, sectionId: section.id, globalIndex });
        globalIndex++;
      }
    }

    return result;
  }

  /**
   * Compute question-level navigation state.
   */
  function computeQuestionState(
    currentQuestionId: string,
    values: Record<string, unknown>,
  ) {
    const visibleQs = getVisibleQuestions(values);
    const total = visibleQs.length;

    if (total === 0) {
      return {
        currentQuestionId: "",
        currentQuestionIndex: 0,
        totalVisibleQuestions: 0,
        questionProgressPercent: 0,
        canGoNextQuestion: false,
      };
    }

    const currentIdx = visibleQs.findIndex((vq) => vq.question.id === currentQuestionId);
    const effectiveIdx = currentIdx >= 0 ? currentIdx : 0;
    const effectiveId = visibleQs[effectiveIdx].question.id;

    const progressPercent = total > 0
      ? Math.round(((effectiveIdx + 1) / total) * 100)
      : 0;

    return {
      currentQuestionId: effectiveId,
      currentQuestionIndex: effectiveIdx,
      totalVisibleQuestions: total,
      questionProgressPercent: Math.min(progressPercent, 100),
      canGoNextQuestion: nextAfter(visibleQs, effectiveIdx, values) !== null,
    };
  }

  /**
   * Resolve the question after the current one. Within a section this is the
   * next visible input question; leaving a section goes through its `onExit`
   * rules, exactly as `nextSection()` does. Returns null at the end.
   */
  function resolveNextQuestionId(
    currentQuestionId: string,
    values: Record<string, unknown>,
  ): VisibleQuestion | null {
    const visibleQs = getVisibleQuestions(values);
    const currentIdx = visibleQs.findIndex((vq) => vq.question.id === currentQuestionId);
    return nextAfter(visibleQs, currentIdx, values);
  }

  function nextAfter(
    visibleQs: VisibleQuestion[],
    currentIdx: number,
    values: Record<string, unknown>,
  ): VisibleQuestion | null {
    if (currentIdx < 0) return null;

    const current = visibleQs[currentIdx];
    const following = visibleQs[currentIdx + 1];
    if (following && following.sectionId === current.sectionId) return following;

    // Sections reached here may hold only display fields; `seen` stops a
    // cycle of those from looping forever.
    const seen = new Set<string>();
    let sectionId = resolveNextSectionId(current.sectionId, values);
    while (sectionId && !seen.has(sectionId)) {
      const target = sectionId;
      const first = visibleQs.find((vq) => vq.sectionId === target);
      if (first) return first;
      seen.add(target);
      sectionId = resolveNextSectionId(target, values);
    }
    return null;
  }

  /**
   * How many steps follow `currentId` along the path the current answers lead
   * to (jump rules and visibility applied). Sections in stepped mode,
   * questions in conversational. A loop is counted once.
   */
  function stepsAhead(currentId: string, values: Record<string, unknown>, conversational: boolean): number {
    const seen = new Set<string>([currentId]);
    let count = 0;
    if (conversational) {
      const visibleQs = getVisibleQuestions(values);
      let idx = visibleQs.findIndex((vq) => vq.question.id === currentId);
      while (idx >= 0) {
        const next = nextAfter(visibleQs, idx, values);
        if (!next || seen.has(next.question.id)) break;
        seen.add(next.question.id);
        count++;
        idx = visibleQs.indexOf(next);
      }
      return count;
    }
    let id = resolveNextSectionId(currentId, values);
    while (id && !seen.has(id)) {
      seen.add(id);
      count++;
      id = resolveNextSectionId(id, values);
    }
    return count;
  }

  /**
   * The footprint as the current values support it. Entries up to `cursor`
   * are the past and are kept; after it, the path is cut at the first entry
   * the values no longer lead to. Returns `path` itself when nothing changes.
   */
  function reconcileFootprint(
    path: string[],
    cursor: number,
    values: Record<string, unknown>,
  ): string[] {
    if (cursor < 0 || cursor >= path.length - 1) return path;
    const visibleQs = getVisibleQuestions(values);
    const indexById = new Map(visibleQs.map((vq, i) => [vq.question.id, i]));
    for (let k = cursor; k < path.length - 1; k++) {
      const next = nextAfter(visibleQs, indexById.get(path[k]) ?? -1, values);
      if (next?.question.id !== path[k + 1]) return path.slice(0, k + 1);
    }
    return path;
  }

  /**
   * The nearest earlier footprint entry that is still visible. Runs on every
   * keystroke (it decides canGoPrevQuestion), so it checks entries one at a
   * time rather than scanning the form — usually it stops at the first.
   */
  function previousOnFootprint(
    path: string[],
    cursor: number,
    values: Record<string, unknown>,
  ): { index: number; question: Question; sectionId: string } | null {
    for (let k = cursor - 1; k >= 0; k--) {
      if (!isVisibleInput(path[k], values)) continue;
      const entry = questionIndex.get(path[k])!;
      return { index: k, question: entry.question, sectionId: entry.section.id };
    }
    return null;
  }

  /**
   * Stepped mode: the section path as the current values support it. Same
   * rule as reconcileFootprint: entries up to `cursor` are kept, and the path
   * is cut at the first step the values no longer lead to.
   */
  function reconcileSectionPath(
    path: string[],
    cursor: number,
    values: Record<string, unknown>,
  ): string[] {
    if (cursor < 0 || cursor >= path.length - 1) return path;
    for (let k = cursor; k < path.length - 1; k++) {
      if (resolveNextSectionId(path[k], values) !== path[k + 1]) return path.slice(0, k + 1);
    }
    return path;
  }

  /** Stepped mode: the nearest earlier entry on the path that is still visible, or -1. */
  function previousSectionOnPath(
    path: string[],
    cursor: number,
    values: Record<string, unknown>,
  ): number {
    const visible = new Set(getVisibleSectionIds(values));
    for (let k = cursor - 1; k >= 0; k--) {
      if (visible.has(path[k])) return k;
    }
    return -1;
  }

  /**
   * Get the initial question ID (first visible input question).
   */
  function getInitialQuestionId(values: Record<string, unknown>): string {
    const visibleQs = getVisibleQuestions(values);
    return visibleQs[0]?.question.id ?? "";
  }

  /**
   * The answers the respondent can see: `values` without the answers of
   * questions that are hidden. A hidden answer counts as unanswered for
   * logic, and hiding one answer can hide others that depend on it, so this
   * repeats until nothing changes. Values that belong to no question pass
   * through. Conditions that hide each other in a loop stop after a bounded
   * number of rounds.
   */
  function activeValues(values: Record<string, unknown>): Record<string, unknown> {
    // Each round walks the questions in schema order and updates as it goes,
    // so a condition on an earlier question sees this round's decision. Most
    // conditions look backwards, so a chain settles in one round, plus one to
    // confirm, instead of one round per link.
    let active = { ...values };
    for (let round = 0; round <= questionIndex.size; round++) {
      let changed = false;
      for (const [id, entry] of questionIndex) {
        if (!(id in values)) continue;
        const shown = shownUnder(entry, active);
        if (shown !== id in active) {
          changed = true;
          if (shown) active[id] = values[id];
          else delete active[id];
        }
      }
      if (!changed) return active;
    }
    return active;
  }

  function shownUnder(
    entry: { question: Question; section: Section },
    values: Record<string, unknown>,
  ): boolean {
    if (entry.section.showIf && !evaluate(entry.section.showIf, values)) return false;
    return !entry.question.showIf || evaluate(entry.question.showIf, values);
  }

  /** Whether `id` names a question in the schema (any type). */
  function isQuestion(id: string): boolean {
    return questionIndex.has(id);
  }

  /**
   * The questions whose answers belong to the respondent's final path: the
   * ones they would be asked now, along the path they took.
   * - classic: every visible input question;
   * - stepped: visible questions in the sections on the path;
   * - conversational: visible questions on the path.
   * Without a path (nothing recorded yet), every visible input question.
   */
  function pathQuestionIds(
    values: Record<string, unknown>,
    mode: "classic" | "stepped" | "conversational",
    footprint: readonly string[],
    footprintIndex: number,
  ): Set<string> {
    const reached = footprint.slice(0, footprintIndex + 1);
    const keep = new Set<string>();
    if (mode === "conversational" && reached.length > 0) {
      for (const id of reached) {
        if (isVisibleInput(id, values)) keep.add(id);
      }
      return keep;
    }
    const sections = new Set(
      mode === "stepped" && reached.length > 0 ? reached : getVisibleSectionIds(values),
    );
    for (const section of schema.sections) {
      if (!sections.has(section.id)) continue;
      for (const question of section.questions) {
        if (isVisibleInput(question.id, values)) keep.add(question.id);
      }
    }
    return keep;
  }

  return {
    getVisibleSectionIds,
    getVisibleSections,
    computeState,
    resolveNextSectionId,
    resolvePrevSectionId,
    markVisited,
    restoreVisited,
    getInitialSectionId,
    // Question-level navigation
    getVisibleQuestions,
    stepsAhead,
    computeQuestionState,
    resolveNextQuestionId,
    getInitialQuestionId,
    reconcileFootprint,
    previousOnFootprint,
    reconcileSectionPath,
    previousSectionOnPath,
    isVisibleInput,
    isQuestion,
    pathQuestionIds,
    activeValues,
  };
}
