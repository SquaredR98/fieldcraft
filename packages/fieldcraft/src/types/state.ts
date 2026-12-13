/**
 * Complete runtime state of a form engine instance. Returned by `engine.getState()`
 * and used by `useSyncExternalStore` in the React renderer.
 *
 * @description This is a read-only snapshot. To mutate state, use engine methods
 * like `setValue()`, `nextSection()`, `submit()`, etc.
 *
 * @since 1.0.0
 */
export type FormState = {
  /**
   * Current field values keyed by field ID: everything entered, including
   * answers to questions that are now hidden (changing back restores them).
   */
  values: Record<string, unknown>;
  /**
   * The answers the respondent can see: `values` without hidden questions'
   * answers. Conditions, calculations, scores and validation read these.
   */
  activeValues: Record<string, unknown>;
  /** Validation errors keyed by field ID. Each field can have multiple error messages. */
  errors: Record<string, string[]>;
  /**
   * Messages from rules with `severity: "warning"` or `"info"`, keyed by field
   * ID. They never block Next or Submit. Show them like errors, once touched.
   *
   * @since 2.0.0
   */
  notices: Record<string, { message: string; severity: "warning" | "info" }[]>;
  /** Warnings keyed by field ID (e.g. calculated field evaluation failures). */
  warnings: Record<string, string>;
  /** Tracks which fields the user has interacted with (focused then blurred). */
  touched: Record<string, boolean>;
  /**
   * Fields with an async validator currently in flight, keyed by field ID.
   *
   * While true the field is **neither valid nor invalid** — the answer is not
   * known yet. Renderers should show a pending affordance rather than a tick
   * or an error, and `submit()` awaits every outstanding check before it
   * decides.
   *
   * @since 1.11.0
   */
  validating: Record<string, boolean>;
  /** True if any field value differs from its initial/prefilled value. */
  isDirty: boolean;

  /** True while the form is actively submitting (between submit call and response). */
  isSubmitting: boolean;
  /** True after a successful submission. */
  isSubmitted: boolean;
  /** Error message from a failed submission attempt. */
  submitError?: string;

  /** True after the user has clicked submit at least once (enables showing all errors). */
  submitAttempted: boolean;

  /** ID of the currently active section. */
  currentSectionId: string;
  /** Zero-based index of the current section among visible sections. */
  currentSectionIndex: number;
  /** Total number of visible sections (excludes sections hidden by `showIf`). */
  totalVisibleSections: number;
  /** Overall form completion percentage (0–100). */
  progressPercent: number;
  /** Ordered list of section IDs that are currently visible. */
  visibleSectionIds: string[];
  /** Section IDs the user has visited (navigated to at least once). */
  visitedSectionIds: string[];

  /** Whether the user can navigate forward (current section is valid or skip is allowed). */
  canGoNext: boolean;
  /** Whether the user can navigate backward (not on the first section). */
  canGoPrev: boolean;
  /** Whether all required fields in the current section pass validation. */
  isCurrentSectionValid: boolean;

  // ── Question-level navigation (for conversational mode) ──

  /** ID of the currently active question (conversational mode). */
  currentQuestionId: string;
  /** Zero-based index of the current question among all visible questions across all sections. */
  currentQuestionIndex: number;
  /** Total number of visible input questions (excludes structural fields hidden by showIf). */
  totalVisibleQuestions: number;
  /** Question-level completion percentage (0–100). More granular than section-based progress. */
  questionProgressPercent: number;
  /** Whether the user can advance to the next question. */
  canGoNextQuestion: boolean;
  /** Whether the user can go back to the previous question. */
  canGoPrevQuestion: boolean;
  /**
   * The path the respondent actually took, one entry per step, in the order
   * they were on them, up to the furthest point reached: question ids in
   * conversational mode, section ids in stepped mode (also the default when
   * no display mode is set). Empty in classic mode, which has no steps. Ids
   * repeat when a backward jump revisits. Back retraces it. Answers live in
   * `values`, never here.
   *
   * @since 2.0.0
   */
  footprint: readonly string[];
  /**
   * Position of the current step (`currentQuestionId` or `currentSectionId`)
   * in `footprint`; -1 when it is empty. @since 2.0.0
   */
  footprintIndex: number;
  /**
   * The step counter along the respondent's path: their position on it
   * (`footprintIndex + 1`), out of that plus the steps the current answers
   * lead to. Changes as answers change the route. 0 / 0 in classic mode.
   * `progressPercent` (stepped) and `questionProgressPercent`
   * (conversational) follow it. @since 2.0.0
   */
  stepNumber: number;
  stepCount: number;

  /** Scoring results keyed by scoring field ID. Used by scoring-type fields. */
  scores: Record<string, number>;
  /** Aggregate score across all scoring fields. */
  totalScore?: number;

  /** Whether a saved draft exists for this form. */
  hasDraft: boolean;
  /** ISO timestamp of the last draft save. */
  lastDraftSavedAt?: string;

  /** Timestamps (epoch ms) of when each field was last focused. Used for analytics timing. */
  focusTimestamps: Record<string, number>;
};
