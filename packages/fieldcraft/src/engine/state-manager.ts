import type { FormState } from "../types/state";
import type { FormEngineSchema, Question } from "../types/schema";
import { evaluate } from "./condition-evaluator";
import { asyncOutcome, fieldNotices, validateField, type FieldNotice } from "./validation-runner";
import { evaluateExpression, extractFieldRefs } from "./calculated-resolver";
import { createNavigation } from "./navigation";
import type { ValidatorRegistry } from "../validators/registry";
import type { CalculatedConfig, ScoringConfig } from "../types/question-types";
import { isQuestionStep } from "./next-candidates";

export type StateManagerConfig = {
  schema: FormEngineSchema;
  initialValues: Record<string, unknown>;
  validatorRegistry?: ValidatorRegistry;
  onStateChange?: (state: FormState) => void;
  onSectionChange?: (sectionId: string, index: number) => void;
  onFieldChange?: (fieldId: string, value: unknown) => void;
};

/**
 * Creates the internal state manager.
 * Manages form values, validation, visibility, navigation, and scores.
 * Uses a pub/sub pattern to notify listeners of state changes.
 */
export function createStateManager(config: StateManagerConfig) {
  const { schema, validatorRegistry } = config;
  const navigation = createNavigation(schema);

  // Build lookup maps for fast access
  const questionMap = new Map<string, Question>();
  const questionSectionMap = new Map<string, string>(); // questionId → sectionId
  for (const section of schema.sections) {
    for (const question of section.questions) {
      questionMap.set(question.id, question);
      questionSectionMap.set(question.id, section.id);
    }
  }

  // Build dependency graph: fieldId → set of fieldIds that depend on it
  const dependencyGraph = buildDependencyGraph(schema);

  // Subscribers
  const listeners = new Set<(state: FormState) => void>();

  // Initialize state
  const initialSectionId = navigation.getInitialSectionId(config.initialValues);
  const isConversational = schema.settings?.displayMode === "conversational";
  // A saved path longer than this is not a real respondent's; drop it.
  const MAX_SAVED_PATH = 10_000;
  // Stepped is also the default when no display mode is set. Classic has no steps.
  const isStepped = !isConversational && schema.settings?.displayMode !== "classic";
  const initialQuestionId = isConversational
    ? navigation.getInitialQuestionId(config.initialValues)
    : "";
  const initialValues: Record<string, unknown> = { ...config.initialValues };
  for (const section of schema.sections) {
    for (const question of section.questions) {
      if (!(question.id in initialValues)) {
        initialValues[question.id] = undefined;
      }
    }
  }
  navigation.markVisited(initialSectionId);

  // The respondent's path (see FormState.footprint). The engine owns this
  // array; state only ever receives copies of it.
  // Question ids in conversational mode, section ids in stepped mode.
  let footprint: string[] = [];
  if (isConversational && initialQuestionId) footprint = [initialQuestionId];
  if (isStepped && initialSectionId) footprint = [initialSectionId];
  let footprintIndex = footprint.length - 1;

  // Fields with a warning or info rule: the only ones that can have notices.
  const noticeFields = schema.sections
    .flatMap((section) => section.questions)
    .filter((q) => q.validation?.some((r) => r.severity === "warning" || r.severity === "info"));

  // Notices from async rules, with the value they were found for.
  const asyncNotices = new Map<string, { value: unknown; notices: FieldNotice[] }>();

  // Cache for logicValues(); declared before the first recompute below uses it.
  let activeCache: { from: Record<string, unknown>; active: Record<string, unknown> } | null =
    null;

  let state: FormState = {
    values: initialValues,
    activeValues: initialValues,
    errors: {},
    notices: {},
    warnings: {},
    touched: {},
    validating: {},
    isDirty: false,

    isSubmitting: false,
    isSubmitted: false,
    submitError: undefined,
    submitAttempted: false,

    currentSectionId: initialSectionId,
    currentSectionIndex: 0,
    totalVisibleSections: 0,
    progressPercent: 0,
    visibleSectionIds: [],
    visitedSectionIds: [initialSectionId],

    canGoNext: false,
    canGoPrev: false,
    isCurrentSectionValid: true,

    // Question-level navigation
    currentQuestionId: initialQuestionId,
    currentQuestionIndex: 0,
    totalVisibleQuestions: 0,
    questionProgressPercent: 0,
    canGoNextQuestion: false,
    canGoPrevQuestion: false,
    footprint: [...footprint],
    footprintIndex,
    stepNumber: 0,
    stepCount: 0,

    scores: {},
    totalScore: undefined,

    hasDraft: false,
    lastDraftSavedAt: undefined,

    focusTimestamps: {},
  };

  // Compute initial derived state
  recomputeAllCalculatedFields();
  recomputeScores();
  recomputeDerivedState();
  state = withPathProgress(state);

  // ---- Public methods ----

  /**
   * The values logic reads: the stored values without hidden questions'
   * answers (a hidden answer counts as unanswered). Cached on the values
   * object, which is replaced on every change.
   */
  function logicValues(): Record<string, unknown> {
    if (activeCache?.from !== state.values) {
      activeCache = { from: state.values, active: navigation.activeValues(state.values) };
    }
    return activeCache.active;
  }

  /** Recompute calculations after `fieldId` changed: all of them if what is visible changed. */
  function recomputeAfterChange(fieldId: string, activeBefore: Record<string, unknown>): void {
    const visibleChanged =
      Object.keys(activeBefore).length !== Object.keys(logicValues()).length ||
      Object.keys(activeBefore).some((id) => !(id in logicValues()));
    if (visibleChanged) {
      recomputeAllCalculatedFields();
    } else {
      recomputeCalculatedFields(fieldId);
    }
  }

  function getState(): FormState {
    return state;
  }

  function subscribe(listener: (state: FormState) => void): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }

  function setValue(fieldId: string, value: unknown): void {
    const prevValue = state.values[fieldId];
    if (prevValue === value) return;
    const activeBefore = logicValues();

    state = {
      ...state,
      values: { ...state.values, [fieldId]: value },
      touched: { ...state.touched, [fieldId]: true },
      isDirty: true,
    };

    config.onFieldChange?.(fieldId, value);

    // Re-validate this field
    const field = questionMap.get(fieldId);
    if (field) {
      const fieldErrors = validateField(field, value, logicValues(), validatorRegistry);
      state = {
        ...state,
        errors: { ...state.errors, [fieldId]: fieldErrors },
      };
    }

    // Recompute calculated fields that depend on this field (all, if visibility changed)
    recomputeAfterChange(fieldId, activeBefore);

    // Recompute scores
    recomputeScores();

    // Recompute derived state (visibility, navigation, etc.)
    recomputeDerivedState();

    notify();
  }

  function setValues(values: Record<string, unknown>): void {
    state = {
      ...state,
      values: { ...state.values, ...values },
      isDirty: true,
    };
    recomputeAllCalculatedFields();
    recomputeScores();
    recomputeDerivedState();
    notify();
  }

  /**
   * Monotonic token per field, so a slow response cannot overwrite a newer one.
   *
   * Type "ab", blur, type "abc", blur: two requests are in flight and the
   * first may land last. Without this the field would show an error computed
   * from a value the user has already replaced.
   */
  const asyncRunId = new Map<string, number>();

  /** True while any async validator is in flight. `submit()` waits on this. */
  const asyncInFlight = new Set<Promise<void>>();

  /**
   * The value each field was last async-verified against, and what came back.
   *
   * Without this the submit gate re-asks the server about a value a blur check
   * just answered — two requests for one question. Keyed by value, so any edit
   * invalidates the entry automatically.
   */
  const asyncVerified = new Map<string, { value: unknown; errors: string[] }>();

  /** The cached async result for a field, if its value is unchanged since. */
  function getVerifiedAsync(fieldId: string, value: unknown): string[] | undefined {
    const hit = asyncVerified.get(fieldId);
    return hit && hit.value === value ? hit.errors : undefined;
  }

  function hasAsyncRules(field: Question): boolean {
    return !!field.validation?.some((r) => r.type === "async");
  }

  /**
   * Runs a field's async validators and merges the result into state.
   *
   * Fails OPEN: if the validator itself throws — endpoint down, 5xx, network
   * gone — the field is left as the synchronous rules found it rather than
   * marked invalid. Blur is a convenience, and an unreachable endpoint should
   * not nag the respondent about something they cannot fix. `submit()` fails
   * CLOSED for the same condition, because that is the gate.
   */
  function runAsyncValidation(fieldId: string): Promise<void> {
    const field = questionMap.get(fieldId);
    if (!field || !hasAsyncRules(field)) return Promise.resolve();

    const runId = (asyncRunId.get(fieldId) ?? 0) + 1;
    asyncRunId.set(fieldId, runId);

    state = { ...state, validating: { ...state.validating, [fieldId]: true } };
    notify();

    const value = state.values[fieldId];
    const task = asyncOutcome(field, value, validatorRegistry, logicValues())
      .then(({ errors: asyncErrors, notices: found }) => {
        // A newer run started while this was in flight — discard this result.
        if (asyncRunId.get(fieldId) !== runId) return;
        const nextValidating = { ...state.validating };
        delete nextValidating[fieldId];
        const sync = validateField(field, state.values[fieldId], logicValues(), validatorRegistry);
        asyncVerified.set(fieldId, { value, errors: asyncErrors });
        asyncNotices.set(fieldId, { value, notices: found });
        state = {
          ...state,
          validating: nextValidating,
          errors: { ...state.errors, [fieldId]: [...sync, ...asyncErrors] },
        };
        recomputeDerivedState();
        notify();
      })
      .catch(() => {
        if (asyncRunId.get(fieldId) !== runId) return;
        const nextValidating = { ...state.validating };
        delete nextValidating[fieldId];
        state = { ...state, validating: nextValidating };
        notify();
      });

    const tracked = task.finally(() => {
      asyncInFlight.delete(tracked);
    });
    asyncInFlight.add(tracked);
    return tracked;
  }

  /**
   * True while any field in a set has an async check in flight.
   *
   * Navigation refuses in that window. Otherwise a respondent can leave a
   * field, advance before the answer returns, and have the error land on a
   * question they can no longer see — the check ran, and told nobody.
   */
  function isValidatingAny(fieldIds: string[]): boolean {
    return fieldIds.some((id) => state.validating[id]);
  }

  /** Resolves once no async validator is in flight. Used by `submit()`. */
  async function settleAsyncValidation(): Promise<void> {
    while (asyncInFlight.size > 0) {
      await Promise.all([...asyncInFlight]);
    }
  }

  /**
   * Merges externally-computed errors into state and marks those fields
   * touched so the renderer shows them.
   *
   * Exists for the async submit gate: `validateFieldAsync` runs outside the
   * state manager, and its findings still have to surface on the fields.
   */
  function setFieldErrors(errors: Record<string, string[]>): void {
    const nextTouched = { ...state.touched };
    for (const id of Object.keys(errors)) nextTouched[id] = true;
    state = {
      ...state,
      errors: { ...state.errors, ...errors },
      touched: nextTouched,
    };
    notify();
  }

  function touchField(fieldId: string): void {
    // The touched flag is set once; validation runs on EVERY blur. It used to
    // return early here, so a field validated on first blur and never again —
    // which matters for async rules, since the value may have changed since.
    const alreadyTouched = !!state.touched[fieldId];
    if (!alreadyTouched) {
      state = {
        ...state,
        touched: { ...state.touched, [fieldId]: true },
      };
    }

    // Run validation on touch (blur)
    const field = questionMap.get(fieldId);
    if (field) {
      const fieldErrors = validateField(
        field,
        state.values[fieldId],
        logicValues(),
        validatorRegistry,
      );
      state = {
        ...state,
        errors: { ...state.errors, [fieldId]: fieldErrors },
      };
    }

    notify();

    // Async rules run after the synchronous ones pass. Checking a server for a
    // value the local rules already rejected wastes a request and shows the
    // respondent two problems when they have one.
    if (field && (state.errors[fieldId]?.length ?? 0) === 0) {
      void runAsyncValidation(fieldId);
    }
  }

  function clearField(fieldId: string): void {
    const newValues = { ...state.values };
    delete newValues[fieldId];
    const newErrors = { ...state.errors };
    delete newErrors[fieldId];
    const newTouched = { ...state.touched };
    delete newTouched[fieldId];

    state = {
      ...state,
      values: newValues,
      errors: newErrors,
      touched: newTouched,
      isDirty: true,
    };

    recomputeCalculatedFields(fieldId);
    recomputeScores();
    recomputeDerivedState();
    notify();
  }

  function nextSection(): boolean {
    const navState = navigation.computeState(state.currentSectionId, logicValues());
    if (!navState.canGoNext) return false;

    // An async check on this section is still open — the answer is not known
    // yet, so advancing would strand its result on a hidden field.
    const currentSectionForAsync = schema.sections.find((s) => s.id === state.currentSectionId);
    if (
      currentSectionForAsync &&
      isValidatingAny(currentSectionForAsync.questions.map((q) => q.id))
    ) {
      return false;
    }

    // Validate all visible fields in the current section before allowing navigation
    const currentSection = schema.sections.find((s) => s.id === state.currentSectionId);
    if (currentSection) {
      const sectionErrors: Record<string, string[]> = {};
      const sectionTouched: Record<string, boolean> = {};
      for (const question of currentSection.questions) {
        if (question.showIf && !evaluate(question.showIf, logicValues())) continue;
        if (isStructuralField(question.type)) continue;
        const errors = validateField(question, state.values[question.id], logicValues(), validatorRegistry);
        if (errors.length > 0) {
          sectionErrors[question.id] = errors;
        }
        sectionTouched[question.id] = true;
      }
      if (Object.keys(sectionErrors).length > 0) {
        // Block navigation — show errors on all fields in section
        state = {
          ...state,
          errors: { ...state.errors, ...sectionErrors },
          touched: { ...state.touched, ...sectionTouched },
          isCurrentSectionValid: false,
        };
        notify();
        return false;
      }
    }

    const nextId = navigation.resolveNextSectionId(state.currentSectionId, logicValues());
    if (!nextId) return false;

    if (isStepped) advanceFootprint(nextId);
    navigation.markVisited(nextId);
    const newNavState = navigation.computeState(nextId, logicValues());

    state = {
      ...state,
      currentSectionId: newNavState.currentSectionId,
      currentSectionIndex: newNavState.currentSectionIndex,
      visitedSectionIds: newNavState.visitedSectionIds,
      canGoNext: newNavState.canGoNext,
      canGoPrev: newNavState.canGoPrev,
      progressPercent: newNavState.progressPercent,
    };
    publishSectionPath();

    config.onSectionChange?.(state.currentSectionId, state.currentSectionIndex);
    notify();
    return true;
  }

  function prevSection(): boolean {
    const prevId = isStepped
      ? retraceSectionPath()
      : navigation.resolvePrevSectionId(state.currentSectionId, logicValues());
    if (!prevId) return false;

    const newNavState = navigation.computeState(prevId, logicValues());

    state = {
      ...state,
      currentSectionId: newNavState.currentSectionId,
      currentSectionIndex: newNavState.currentSectionIndex,
      visitedSectionIds: newNavState.visitedSectionIds,
      canGoNext: newNavState.canGoNext,
      canGoPrev: newNavState.canGoPrev,
      progressPercent: newNavState.progressPercent,
    };
    publishSectionPath();

    config.onSectionChange?.(state.currentSectionId, state.currentSectionIndex);
    notify();
    return true;
  }

  function jumpTo(sectionId: string): boolean {
    const visibleIds = navigation.getVisibleSectionIds(logicValues());
    if (!visibleIds.includes(sectionId)) return false;

    if (isStepped) moveAlongOrBranch(sectionId);
    navigation.markVisited(sectionId);
    const newNavState = navigation.computeState(sectionId, logicValues());

    state = {
      ...state,
      currentSectionId: newNavState.currentSectionId,
      currentSectionIndex: newNavState.currentSectionIndex,
      visitedSectionIds: newNavState.visitedSectionIds,
      canGoNext: newNavState.canGoNext,
      canGoPrev: newNavState.canGoPrev,
      progressPercent: newNavState.progressPercent,
    };
    publishSectionPath();

    config.onSectionChange?.(state.currentSectionId, state.currentSectionIndex);
    notify();
    return true;
  }

  // ── The footprint ──

  /** Follow the path ahead if it goes to `id`; otherwise this is a new branch. */
  function advanceFootprint(id: string): void {
    if (footprint[footprintIndex + 1] === id) {
      footprintIndex++;
    } else {
      footprint = [...footprint.slice(0, footprintIndex + 1), id];
      footprintIndex = footprint.length - 1;
    }
  }

  /** jumpTo: a section already on the path moves the cursor there; any other branches. */
  function moveAlongOrBranch(id: string): void {
    const behind = footprint.lastIndexOf(id, footprintIndex);
    const ahead = footprint.indexOf(id, footprintIndex);
    const onPath = behind >= 0 ? behind : ahead;
    if (onPath >= 0) {
      footprintIndex = onPath;
    } else {
      advanceFootprint(id);
    }
  }

  /**
   * Stepped Back: the nearest earlier visible section on the path. With no
   * path behind (a restored draft starts with none), fall back to the
   * visited-history rule and record that section before the current one.
   */
  function retraceSectionPath(): string | null {
    const k = navigation.previousSectionOnPath(footprint, footprintIndex, logicValues());
    if (k >= 0) {
      footprintIndex = k;
      return footprint[k];
    }
    const prevId = navigation.resolvePrevSectionId(state.currentSectionId, logicValues());
    if (prevId) {
      footprint = [
        ...footprint.slice(0, footprintIndex),
        prevId,
        ...footprint.slice(footprintIndex),
      ];
    }
    return prevId;
  }

  /** Copy the stepped path into state. canGoPrev also allows the visited-history fallback. */
  function publishSectionPath(): void {
    if (!isStepped) return;
    const back = navigation.previousSectionOnPath(footprint, footprintIndex, logicValues());
    state = {
      ...state,
      footprint: [...footprint],
      footprintIndex,
      canGoPrev: back >= 0 || state.canGoPrev,
    };
  }

  // ── Going to a step: the deep-link guard ──

  /** Where `id` is on the path: the nearest entry at or behind the cursor, else ahead; -1 if absent. */
  function pathIndexOf(id: string): number {
    if (footprintIndex < 0) return -1;
    const behind = footprint.lastIndexOf(id, footprintIndex);
    return behind >= 0 ? behind : footprint.indexOf(id, footprintIndex);
  }

  function stepIsShown(id: string): boolean {
    if (isConversational) return navigation.isVisibleInput(id, logicValues());
    return navigation.getVisibleSectionIds(logicValues()).includes(id);
  }

  /** The step's shown inputs have no errors and nothing is still validating. Read-only. */
  function stepIsValid(id: string): boolean {
    const ids = isConversational
      ? [id]
      : (schema.sections.find((s) => s.id === id)?.questions.map((q) => q.id) ?? []);
    if (isValidatingAny(ids)) return false;
    return ids.every((qid) => {
      const question = questionMap.get(qid);
      if (!question || isStructuralField(question.type)) return true;
      if (question.showIf && !evaluate(question.showIf, logicValues())) return true;
      return validateField(question, state.values[qid], logicValues(), validatorRegistry).length === 0;
    });
  }

  /**
   * Whether the respondent may be on step `id` now: it is on their path, it
   * is still shown, and going forward never passes a step that is no longer
   * valid. Classic mode has no steps. Changes nothing.
   */
  function canGoToStep(id: string): boolean {
    if (!isConversational && !isStepped) return false;
    const target = pathIndexOf(id);
    if (target < 0 || !stepIsShown(id)) return false;
    for (let k = footprintIndex; k < target; k++) {
      if (stepIsShown(footprint[k]) && !stepIsValid(footprint[k])) return false;
    }
    return true;
  }

  function goToStep(id: string): boolean {
    if (!canGoToStep(id)) return false;
    const target = pathIndexOf(id);
    if (target === footprintIndex) return true;
    footprintIndex = target;

    const sectionId = isConversational ? (questionSectionMap.get(id) ?? state.currentSectionId) : id;
    const sectionChanged = sectionId !== state.currentSectionId;
    state = {
      ...state,
      currentSectionId: sectionId,
      ...(isConversational && { currentQuestionId: id }),
    };
    recomputeDerivedState();
    if (sectionChanged) config.onSectionChange?.(state.currentSectionId, state.currentSectionIndex);
    notify();
    return true;
  }

  // ── Question-level navigation ──

  function nextQuestion(): boolean {
    const next = navigation.resolveNextQuestionId(state.currentQuestionId, logicValues());
    if (!next) return false;

    // Same rule as nextSection: do not advance past an unanswered check.
    if (isValidatingAny([state.currentQuestionId])) return false;

    // Validate the current question before advancing
    const currentQ = questionMap.get(state.currentQuestionId);
    if (currentQ && !isStructuralField(currentQ.type)) {
      const errors = validateField(
        currentQ,
        state.values[currentQ.id],
        logicValues(),
        validatorRegistry,
      );
      if (errors.length > 0) {
        state = {
          ...state,
          errors: { ...state.errors, [currentQ.id]: errors },
          touched: { ...state.touched, [currentQ.id]: true },
        };
        notify();
        return false;
      }
    }

    advanceFootprint(next.question.id);

    // Move to the next question
    state = { ...state, currentQuestionId: next.question.id };

    // If the next question is in a different section, navigate the section too
    if (next.sectionId !== state.currentSectionId) {
      navigation.markVisited(next.sectionId);
      const navState = navigation.computeState(next.sectionId, logicValues());
      state = {
        ...state,
        currentSectionId: navState.currentSectionId,
        currentSectionIndex: navState.currentSectionIndex,
        visitedSectionIds: navState.visitedSectionIds,
        canGoNext: navState.canGoNext,
        canGoPrev: navState.canGoPrev,
        progressPercent: navState.progressPercent,
      };
      config.onSectionChange?.(state.currentSectionId, state.currentSectionIndex);
    }

    recomputeDerivedState();
    notify();
    return true;
  }

  function prevQuestion(): boolean {
    // Back retraces the path taken, not schema order.
    const step = navigation.previousOnFootprint(footprint, footprintIndex, logicValues());
    if (!step) return false;
    footprintIndex = step.index;
    const prev = { question: step.question, sectionId: step.sectionId };

    state = { ...state, currentQuestionId: prev.question.id };

    // If the prev question is in a different section, navigate the section too
    if (prev.sectionId !== state.currentSectionId) {
      const navState = navigation.computeState(prev.sectionId, logicValues());
      state = {
        ...state,
        currentSectionId: navState.currentSectionId,
        currentSectionIndex: navState.currentSectionIndex,
        visitedSectionIds: navState.visitedSectionIds,
        canGoNext: navState.canGoNext,
        canGoPrev: navState.canGoPrev,
        progressPercent: navState.progressPercent,
      };
      config.onSectionChange?.(state.currentSectionId, state.currentSectionIndex);
    }

    recomputeDerivedState();
    notify();
    return true;
  }

  function setSubmitting(submitting: boolean): void {
    state = { ...state, isSubmitting: submitting };
    notify();
  }

  function setSubmitted(submitted: boolean, error?: string): void {
    state = {
      ...state,
      isSubmitted: submitted,
      isSubmitting: false,
      submitError: error,
    };
    notify();
  }

  function setSubmitAttempted(): void {
    state = { ...state, submitAttempted: true };

    // Re-validate all visible fields now that submit was attempted
    revalidateAllVisibleFields();

    notify();
  }

  function setDraftState(hasDraft: boolean, savedAt?: string): void {
    state = {
      ...state,
      hasDraft,
      lastDraftSavedAt: savedAt,
    };
    notify();
  }

  function restoreFromDraft(
    values: Record<string, unknown>,
    currentSectionId: string,
    visitedSectionIds: string[],
    saved: { footprint?: unknown; footprintIndex?: unknown } = {},
  ): void {
    // Restore values first so visibility can be evaluated
    state = {
      ...state,
      values: { ...values },
      isDirty: false,
    };

    // Filter visited sections to only those currently visible
    const visibleIds = navigation.getVisibleSectionIds(logicValues());
    const validVisitedIds = visitedSectionIds.filter(id => visibleIds.includes(id));
    navigation.restoreVisited(validVisitedIds);
    const effectiveSectionId = visibleIds.includes(currentSectionId)
      ? currentSectionId
      : (visibleIds[0] ?? schema.sections[0]?.id ?? "");

    const navState = navigation.computeState(effectiveSectionId, logicValues());
    state = {
      ...state,
      currentSectionId: navState.currentSectionId,
      currentSectionIndex: navState.currentSectionIndex,
      visibleSectionIds: navState.visibleSectionIds,
      visitedSectionIds: navState.visitedSectionIds,
      canGoNext: navState.canGoNext,
      canGoPrev: navState.canGoPrev,
      totalVisibleSections: navState.totalVisibleSections,
      progressPercent: navState.progressPercent,
    };

    recomputeAllCalculatedFields();
    recomputeScores();
    // After calculated fields: jump conditions may read them.
    if (isConversational || isStepped) {
      if (!restorePath(saved.footprint, saved.footprintIndex)) {
        restoreWithoutPath(navState.currentSectionId);
      }
      recomputeDerivedState();
    }
    notify();
  }

  /** A saved path, if it is well formed for this form; null drops it entirely. */
  function readSavedPath(saved: unknown, savedIndex: unknown): { path: string[]; index: number } | null {
    if (!Array.isArray(saved) || saved.length === 0 || saved.length > MAX_SAVED_PATH) return null;
    if (typeof savedIndex !== "number" || !Number.isInteger(savedIndex) || savedIndex < 0) return null;
    const isStep = (id: unknown) => {
      if (typeof id !== "string") return false;
      if (!isConversational) return schema.sections.some((s) => s.id === id);
      const question = questionMap.get(id);
      return question !== undefined && isQuestionStep(question);
    };
    return saved.every(isStep) ? { path: saved as string[], index: savedIndex } : null;
  }

  /**
   * Resume on the saved path. Untrusted: it must start at the form's first
   * step, and it is cut at the first step the restored answers no longer
   * lead to. Returns false when the path cannot be used at all.
   */
  function restorePath(saved: unknown, savedIndex: unknown): boolean {
    const read = readSavedPath(saved, savedIndex);
    if (!read) return false;
    const first = isConversational
      ? navigation.getInitialQuestionId(logicValues())
      : navigation.getInitialSectionId(logicValues());
    if (read.path[0] !== first) return false;
    const path = isConversational
      ? navigation.reconcileFootprint(read.path, 0, logicValues())
      : navigation.reconcileSectionPath(read.path, 0, logicValues());
    footprint = [...path];
    footprintIndex = Math.min(read.index, footprint.length - 1);
    const step = footprint[footprintIndex];
    state = isConversational
      ? { ...state, currentQuestionId: step, currentSectionId: questionSectionMap.get(step) ?? state.currentSectionId }
      : { ...state, currentSectionId: step };
    return true;
  }

  /** No usable path (a 1.x draft): start it at the resumed step. */
  function restoreWithoutPath(sectionId: string): void {
    if (isConversational) {
      const visible = navigation.getVisibleQuestions(logicValues());
      const step =
        visible.find((vq) => vq.sectionId === sectionId)?.question.id ??
        navigation.getInitialQuestionId(logicValues());
      state = { ...state, currentQuestionId: step, currentSectionId: questionSectionMap.get(step) ?? sectionId };
      footprint = step ? [step] : [];
    } else {
      footprint = sectionId ? [sectionId] : [];
    }
    footprintIndex = footprint.length - 1;
  }

  // ---- Internal helpers ----

  /**
   * The step counter along the respondent's path: their position on the
   * footprint, out of that plus the steps the current answers lead to.
   * Progress percent follows it. Classic mode has no steps.
   */
  function withPathProgress(s: FormState): FormState {
    if (!(isConversational || isStepped) || footprintIndex < 0) {
      return { ...s, stepNumber: 0, stepCount: 0 };
    }
    const stepNumber = footprintIndex + 1;
    const stepCount =
      stepNumber + navigation.stepsAhead(footprint[footprintIndex], logicValues(), isConversational);
    const percent = Math.min(100, Math.round((stepNumber / stepCount) * 100));
    return {
      ...s,
      stepNumber,
      stepCount,
      ...(isConversational ? { questionProgressPercent: percent } : { progressPercent: percent }),
    };
  }

  function notify(): void {
    // A new state reference, so useSyncExternalStore detects the change.
    state = withPathProgress(state);
    for (const listener of listeners) {
      try {
        listener(state);
      } catch (error) {
        console.error("[FieldCraft] Subscriber error:", error);
      }
    }
    try {
      config.onStateChange?.(state);
    } catch (error) {
      console.error("[FieldCraft] onStateChange error:", error);
    }
  }

  function recomputeDerivedState(): void {
    const navState = navigation.computeState(state.currentSectionId, logicValues());

    // Check if current section is valid
    const currentSection = schema.sections.find((s) => s.id === navState.currentSectionId);
    let isCurrentSectionValid = true;
    if (currentSection) {
      for (const question of currentSection.questions) {
        if (question.showIf && !evaluate(question.showIf, logicValues())) continue;
        if (isStructuralField(question.type)) continue;
        const errors = validateField(
          question,
          state.values[question.id],
          logicValues(),
          validatorRegistry,
        );
        if (errors.length > 0) {
          isCurrentSectionValid = false;
          break;
        }
      }
    }

    const notices: FormState["notices"] = {};
    for (const question of noticeFields) {
      if (question.showIf && !evaluate(question.showIf, logicValues())) continue;
      const found = fieldNotices(question, state.values[question.id], logicValues(), validatorRegistry);
      if (found.length > 0) notices[question.id] = found;
    }
    for (const [id, entry] of asyncNotices) {
      if (entry.notices.length === 0 || entry.value !== state.values[id]) continue;
      const question = questionMap.get(id);
      if (question?.showIf && !evaluate(question.showIf, logicValues())) continue;
      notices[id] = [...(notices[id] ?? []), ...entry.notices];
    }

    state = {
      ...state,
      currentSectionId: navState.currentSectionId,
      currentSectionIndex: navState.currentSectionIndex,
      visibleSectionIds: navState.visibleSectionIds,
      visitedSectionIds: navState.visitedSectionIds,
      canGoNext: navState.canGoNext,
      canGoPrev: navState.canGoPrev,
      totalVisibleSections: navState.totalVisibleSections,
      progressPercent: navState.progressPercent,
      isCurrentSectionValid,
      activeValues: logicValues(),
      notices,
    };

    if (isStepped) {
      footprint = navigation.reconcileSectionPath(footprint, footprintIndex, logicValues());
      // The current section was hidden and the engine fell back to the first
      // visible one, so the path restarts there.
      if (state.currentSectionId !== footprint[footprintIndex]) {
        footprint = state.currentSectionId ? [state.currentSectionId] : [];
        footprintIndex = footprint.length - 1;
      }
      publishSectionPath();
    }

    // Compute question-level navigation state only in conversational mode
    // to avoid expensive iteration on every keystroke in stepped/classic modes
    if (schema.settings?.displayMode === "conversational") {
      footprint = navigation.reconcileFootprint(footprint, footprintIndex, logicValues());
      const questionNav = navigation.computeQuestionState(
        state.currentQuestionId,
        logicValues(),
      );
      // The current question was hidden and the engine fell back to the first
      // visible one, so the path restarts there.
      if (questionNav.currentQuestionId !== footprint[footprintIndex]) {
        footprint = questionNav.currentQuestionId ? [questionNav.currentQuestionId] : [];
        footprintIndex = footprint.length - 1;
      }
      state = {
        ...state,
        currentQuestionId: questionNav.currentQuestionId,
        currentQuestionIndex: questionNav.currentQuestionIndex,
        totalVisibleQuestions: questionNav.totalVisibleQuestions,
        questionProgressPercent: questionNav.questionProgressPercent,
        canGoNextQuestion: questionNav.canGoNextQuestion,
        canGoPrevQuestion:
          navigation.previousOnFootprint(footprint, footprintIndex, logicValues()) !== null,
        footprint: [...footprint],
        footprintIndex,
      };
    }
  }

  function evaluateCalculatedSubset(fieldIds: Set<string>): void {
    if (fieldIds.size === 0) return;

    // Filter to only calculated fields with expressions
    const calcQuestions: Question[] = [];
    const calcQuestionIds = new Set<string>();

    for (const id of fieldIds) {
      const q = questionMap.get(id);
      if (q && q.type === "calculated") {
        const calcConfig = q.config as CalculatedConfig | undefined;
        if (calcConfig?.expression) {
          calcQuestions.push(q);
          calcQuestionIds.add(id);
        }
      }
    }

    if (calcQuestions.length === 0) return;

    // Topological sort (Kahn's algorithm) among the subset
    const inDegree = new Map<string, number>();
    const adj = new Map<string, Set<string>>();

    for (const id of calcQuestionIds) {
      inDegree.set(id, 0);
      adj.set(id, new Set());
    }

    for (const q of calcQuestions) {
      const calcConfig = q.config as CalculatedConfig;
      const refs = extractFieldRefs(calcConfig.expression);
      for (const ref of refs) {
        if (calcQuestionIds.has(ref) && ref !== q.id) {
          // ref -> q.id (q depends on ref)
          const neighbors = adj.get(ref)!;
          if (!neighbors.has(q.id)) {
            neighbors.add(q.id);
            inDegree.set(q.id, (inDegree.get(q.id) ?? 0) + 1);
          }
        }
      }
    }

    const queue: string[] = [];
    for (const [id, deg] of inDegree.entries()) {
      if (deg === 0) {
        queue.push(id);
      }
    }

    const sortedIds: string[] = [];
    while (queue.length > 0) {
      const current = queue.shift()!;
      sortedIds.push(current);
      const neighbors = adj.get(current);
      if (neighbors) {
        for (const neighbor of neighbors) {
          const newDeg = (inDegree.get(neighbor) ?? 1) - 1;
          inDegree.set(neighbor, newDeg);
          if (newDeg === 0) {
            queue.push(neighbor);
          }
        }
      }
    }

    // Append any circular / remaining nodes to guarantee they get evaluated.
    // Uses a Set for O(1) membership instead of Array.includes (O(n) per check).
    if (sortedIds.length < calcQuestions.length) {
      const sortedSet = new Set(sortedIds);
      for (const id of calcQuestionIds) {
        if (!sortedSet.has(id)) {
          sortedIds.push(id);
        }
      }
    }

    // Clone once, mutate locally, commit once. Cloning `values`/`warnings` on
    // every iteration made this O(n²) in the number of calculated fields —
    // a 400-deep chain cost ~16ms per keystroke.
    const nextValues = { ...state.values };
    const nextWarnings = { ...state.warnings };
    let changed = false;
    // Inputs are what the respondent can see; results computed in this pass
    // are added as they come, unless the calculated field itself is hidden.
    const active = logicValues();
    const inputs = { ...active };

    for (const id of sortedIds) {
      const question = questionMap.get(id);
      if (!question || question.type !== "calculated") continue;
      const calcConfig = question.config as CalculatedConfig | undefined;
      if (!calcConfig?.expression) continue;

      // Read from inputs so later fields see earlier results in the same pass.
      const { value, warning } = evaluateExpression(calcConfig.expression, inputs);

      if (warning) {
        nextWarnings[id] = warning;
      } else {
        delete nextWarnings[id];
      }

      if (value !== null) {
        nextValues[id] = value;
        if (navigation.isVisibleInput(id, active)) inputs[id] = value;
      } else {
        delete nextValues[id];
        delete inputs[id];
      }
      changed = true;
    }

    if (changed) {
      state = {
        ...state,
        values: nextValues,
        warnings: nextWarnings,
      };
    }
  }

  function recomputeCalculatedFields(changedFieldId: string): void {
    // Collect all transitive dependents of changedFieldId
    const affected = new Set<string>();
    const toVisit = [changedFieldId];
    const visited = new Set<string>([changedFieldId]);

    while (toVisit.length > 0) {
      const current = toVisit.shift()!;
      const dependents = dependencyGraph.get(current);
      if (dependents) {
        for (const depId of dependents) {
          const q = questionMap.get(depId);
          if (q && q.type === "calculated") {
            affected.add(depId);
          }
          if (!visited.has(depId)) {
            visited.add(depId);
            toVisit.push(depId);
          }
        }
      }
    }

    evaluateCalculatedSubset(affected);
  }

  function recomputeAllCalculatedFields(): void {
    const allCalculatedIds = new Set<string>();
    for (const [id, question] of questionMap) {
      if (question.type === "calculated") {
        allCalculatedIds.add(id);
      }
    }
    evaluateCalculatedSubset(allCalculatedIds);
  }

  function recomputeScores(): void {
    const scores: Record<string, number> = {};
    let totalScore = 0;
    let hasScoring = false;

    for (const [id, question] of questionMap) {
      if (question.type !== "scoring") continue;
      const scoringConfig = question.config as ScoringConfig | undefined;
      if (!scoringConfig?.options) continue;

      hasScoring = true;
      const selectedValue = logicValues()[id];
      const selectedOption = scoringConfig.options.find((opt) => opt.value === selectedValue);
      if (selectedOption) {
        scores[id] = selectedOption.score;
        totalScore += selectedOption.score;
      }
    }

    state = {
      ...state,
      scores,
      totalScore: hasScoring ? totalScore : undefined,
    };
  }

  function resetField(fieldId: string): void {
    const initialValue = config.initialValues[fieldId];
    const newValues = { ...state.values };
    if (initialValue !== undefined) {
      newValues[fieldId] = initialValue;
    } else {
      delete newValues[fieldId];
    }
    const newErrors = { ...state.errors };
    delete newErrors[fieldId];
    const newTouched = { ...state.touched };
    delete newTouched[fieldId];
    const newWarnings = { ...state.warnings };
    delete newWarnings[fieldId];

    state = {
      ...state,
      values: newValues,
      errors: newErrors,
      touched: newTouched,
      warnings: newWarnings,
    };

    recomputeCalculatedFields(fieldId);
    recomputeScores();
    recomputeDerivedState();
    notify();
  }

  function resetForm(): void {
    state = {
      ...state,
      values: { ...config.initialValues },
      errors: {},
      warnings: {},
      notices: {},
      touched: {},
      validating: {},
      isDirty: false,
      isSubmitted: false,
      isSubmitting: false,
      submitError: undefined,
      submitAttempted: false,
    };

    if (isConversational) {
      // A reset starts the respondent over, so position and path go too.
      const first = navigation.getInitialQuestionId(logicValues());
      footprint = first ? [first] : [];
      footprintIndex = footprint.length - 1;
      state = {
        ...state,
        currentQuestionId: first,
        currentSectionId: questionSectionMap.get(first) ?? state.currentSectionId,
      };
    }
    if (isStepped) {
      const first = navigation.getInitialSectionId(logicValues());
      navigation.restoreVisited(first ? [first] : []);
      footprint = first ? [first] : [];
      footprintIndex = footprint.length - 1;
      state = { ...state, currentSectionId: first };
    }

    recomputeAllCalculatedFields();
    recomputeScores();
    recomputeDerivedState();
    notify();
  }

  function getFieldState(fieldId: string) {
    const question = questionMap.get(fieldId);
    return {
      value: state.values[fieldId],
      error: state.errors[fieldId] ?? [],
      touched: state.touched[fieldId] ?? false,
      visible: question?.showIf ? evaluate(question.showIf, logicValues()) : true,
      disabled: question?.disabled
        ? typeof question.disabled === "boolean"
          ? question.disabled
          : evaluate(question.disabled, logicValues())
        : false,
      readonly: question?.readonly
        ? typeof question.readonly === "boolean"
          ? question.readonly
          : evaluate(question.readonly, logicValues())
        : false,
      required: question?.required
        ? typeof question.required === "boolean"
          ? question.required
          : evaluate(question.required, logicValues())
        : false,
      warning: state.warnings[fieldId],
    };
  }

  function getChangedFields(): Record<string, unknown> {
    const changed: Record<string, unknown> = {};
    for (const [id, value] of Object.entries(state.values)) {
      if (value !== config.initialValues[id]) {
        changed[id] = value;
      }
    }
    // Check for fields that were in initial but removed
    for (const id of Object.keys(config.initialValues)) {
      if (!(id in state.values)) {
        changed[id] = undefined;
      }
    }
    return changed;
  }

  function focusField(fieldId: string): void {
    state = {
      ...state,
      focusTimestamps: {
        ...state.focusTimestamps,
        [fieldId]: Date.now(),
      },
    };
  }

  /** Validates every visible input and marks it touched, so its error shows. */
  function revalidateAllVisibleFields(): void {
    const newErrors: Record<string, string[]> = {};
    const newTouched = { ...state.touched };
    for (const section of schema.sections) {
      if (section.showIf && !evaluate(section.showIf, logicValues())) continue;
      for (const question of section.questions) {
        if (question.showIf && !evaluate(question.showIf, logicValues())) continue;
        if (isStructuralField(question.type)) continue;
        newTouched[question.id] = true;
        const errors = validateField(
          question,
          state.values[question.id],
          logicValues(),
          validatorRegistry,
        );
        if (errors.length > 0) {
          newErrors[question.id] = errors;
        }
      }
    }
    state = { ...state, errors: newErrors, touched: newTouched };
  }

  function clearSubscribers(): void {
    listeners.clear();
  }

  return {
    getState,
    subscribe,
    clearSubscribers,
    setValue,
    setValues,
    touchField,
    setFieldErrors,
    getVerifiedAsync,
    runAsyncValidation,
    settleAsyncValidation,
    clearField,
    nextSection,
    prevSection,
    jumpTo,
    nextQuestion,
    prevQuestion,
    canGoToStep,
    goToStep,
    setSubmitting,
    setSubmitted,
    setSubmitAttempted,
    setDraftState,
    restoreFromDraft,
    resetField,
    resetForm,
    getFieldState,
    getChangedFields,
    focusField,
    notify,
    navigation,
  };
}

// ---- Helpers ----

function isStructuralField(type: string): boolean {
  return [
    "section_header",
    "info_block",
    "page_break",
    "welcome-screen",
    "thank-you-screen",
    "rich-text",
    "image",
    "video",
    "divider",
    "spacer",
  ].includes(type);
}

/**
 * Build a dependency graph: fieldId → Set of fieldIds that depend on it.
 * Used for efficient recalculation of calculated fields.
 */
function buildDependencyGraph(schema: FormEngineSchema): Map<string, Set<string>> {
  const graph = new Map<string, Set<string>>();

  for (const section of schema.sections) {
    for (const question of section.questions) {
      if (question.type === "calculated" && question.config) {
        const calcConfig = question.config as CalculatedConfig;
        if (calcConfig.expression) {
          const refs = extractFieldRefs(calcConfig.expression);
          for (const ref of refs) {
            if (!graph.has(ref)) {
              graph.set(ref, new Set());
            }
            graph.get(ref)!.add(question.id);
          }
        }
      }
    }
  }

  return graph;
}
