import type { FormEngineSchema, Section, Question } from "../types/schema";
import type { FormState } from "../types/state";
import type { FormResponse, SubmitResult } from "../types/response";
import type { SubmitAdapter, DraftAdapter, AnalyticsAdapter } from "../types/adapters";
import type { CustomValidator, AsyncValidator } from "../types/validation";
import type { ConditionExpression } from "../types/conditions";
import { validateFieldAsync } from "./validation-runner";
import { createStateManager } from "./state-manager";
import { createValidatorRegistry } from "../validators/registry";
import { evaluate } from "./condition-evaluator";
import { validateSection as runValidateSection, validateAll } from "./validation-runner";
import { resolvePrefill } from "./prefill-resolver";
import { createDraftManager, sensitiveFieldIds, type DraftSnapshot } from "./draft-manager";
import { runSubmission } from "./submission-pipeline";
import { generateSessionToken } from "../utils/session-token";
import { forgetSessionToken, hasLocalStorage, stableSessionToken } from "../utils/stable-session";
import { isTelemetryEnabled, collectTelemetryData, sendTelemetryEvent } from "./telemetry";
import { createAnalyticsEmitter } from "./analytics-emitter";
import type { FieldCraftEvent } from "./analytics-emitter";
import type { ValidationMessagesInput } from "../validators/messages";
import { interpolate as interpolateText, type FormatValue, type InterpolateOptions } from "./interpolate";

/**
 * Configuration options for creating a form engine instance via {@link createEngine}.
 *
 * @example
 * ```typescript
 * const engine = createEngine(schema, {
 *   initialValues: { name: "Jane" },
 *   onSubmit: async (response) => {
 *     await fetch("/api/submit", { method: "POST", body: JSON.stringify(response) });
 *   },
 *   validators: {
 *     uniqueEmail: (value) => {
 *       // custom sync validation
 *       return undefined; // no error
 *     },
 *   },
 * });
 * ```
 *
 * @since 1.0.0
 */
export type EngineOptions = {
  /** Engine mode. `"uncontrolled"` (default) manages state internally. `"controlled"` expects external state management. */
  mode?: "controlled" | "uncontrolled";
  /** Pre-populated field values keyed by question ID. Merged on top of schema defaults and prefill. */
  initialValues?: Record<string, unknown>;
  /** Prefill values resolved from props, URL parameters, or both. See {@link PrefillConfig}. */
  prefillValues?: Record<string, unknown>;
  /** One or more submission adapters that persist the response on submit. */
  adapters?: SubmitAdapter | SubmitAdapter[];
  /** Optional draft adapter for server-side draft persistence. */
  draftAdapter?: DraftAdapter;
  /** Optional analytics adapter for tracking form interactions. */
  analytics?: AnalyticsAdapter;
  /** Callback invoked on successful submission. If provided, takes precedence over adapters. */
  onSubmit?: (response: FormResponse) => void | Promise<void>;
  /** Fires on every state change (value updates, navigation, validation). */
  onStateChange?: (state: FormState) => void;
  /** Fires when the active section changes. Receives the new section ID and its visible index. */
  onSectionChange?: (sectionId: string, index: number) => void;
  /** Fires when any field value changes. Receives the field ID and new value. */
  onFieldChange?: (fieldId: string, value: unknown) => void;
  /** Called after validation completes (section or full-form). Receives the validation result. @since 1.4.0 */
  onValidationComplete?: (result: ValidationResult) => void;
  /**
   * Called after validation passes, before adapters run. Return a modified response
   * to continue, or `false` to cancel the submission.
   * @since 1.4.0
   */
  beforeSubmit?: (response: FormResponse) => FormResponse | false | Promise<FormResponse | false>;
  /** Named custom validators referenced by `{ type: "custom", name: "..." }` validation rules. */
  validators?: Record<string, CustomValidator>;
  /**
   * How a value reads inside `{{field}}` text; return `undefined` to keep
   * ours (option labels, items joined with commas). @since 2.0.0
   */
  formatValue?: FormatValue;
  /** Named async validators referenced by `{ type: "async", endpoint: "..." }` validation rules. */
  asyncValidators?: Record<string, AsyncValidator>;
  /**
   * Validation text: some keys (`{ required: "Pflichtfeld" }`, with `{name}`
   * placeholders), or a function that returns `undefined` to keep English.
   * A rule's own `message` in the schema wins. @since 2.0.0
   */
  messages?: ValidationMessagesInput;
  /** Explicit session token for draft storage. Auto-generated if omitted. */
  sessionToken?: string;
  /** Arbitrary metadata to attach to the form response. Merged with schema-level metadata on submit. @since 1.4.0 */
  metadata?: Record<string, unknown>;
  /**
   * Unified analytics callback. Receives all form interaction events as a discriminated union.
   * Forward to Google Analytics, Segment, Mixpanel, or any analytics service.
   * @since 1.4.0
   */
  onEvent?: (event: FieldCraftEvent) => void;
  /**
   * Auto-save interval in milliseconds. When set with `allowDraftSave`, drafts
   * are automatically saved at this interval. E.g. `30000` for every 30 seconds.
   * @since 1.4.0
   */
  autoSaveIntervalMs?: number;
  /**
   * Draft migration functions keyed by the schema version the draft was saved with.
   * When a draft is loaded that was saved under a different schema version,
   * the matching migration function transforms the draft to the current schema format.
   *
   * @example
   * ```typescript
   * draftMigrations: {
   *   "1.0.0": (draft) => ({
   *     ...draft,
   *     values: { ...draft.values, newField: "default" },
   *   }),
   * }
   * ```
   * @since 1.4.0
   */
  draftMigrations?: Record<
    string,
    (draft: import("./draft-manager").DraftSnapshot) => import("./draft-manager").DraftSnapshot
  >;
  /**
   * Overrides the telemetry default for this engine. `false` disables it,
   * `true` enables it even where it would otherwise be off.
   *
   * Anonymous telemetry is **on by default on Node and edge runtimes, and
   * off in a browser** — `createEngine()` runs on every render, so browser
   * events would come from your respondents rather than from you. Falls back
   * to `FIELDCRAFT_TELEMETRY_ENABLED` when omitted; this option wins over it
   * in both directions.
   *
   * @see https://fieldcraft.squaredr.tech/docs/core-concepts/telemetry
   */
  telemetry?: boolean;
};

/**
 * Result of a synchronous validation pass over one section or the entire form.
 *
 * @since 1.0.0
 */
export type ValidationResult = {
  /** `true` if zero errors were found. */
  valid: boolean;
  /** Map of field IDs to their error message arrays. Empty object when valid. */
  errors: Record<string, string[]>;
  /** ID of the first field with errors (useful for scrolling/focus). */
  firstErrorFieldId?: string;
  /** Section containing the first error field. */
  firstErrorSectionId?: string;
};

/**
 * The public API surface of a FieldCraft form engine instance.
 *
 * Created by {@link createEngine}. All methods are synchronous unless
 * noted otherwise. The engine follows a pub/sub pattern — call
 * {@link FormEngine.subscribe | subscribe} to react to state changes.
 *
 * @example
 * ```typescript
 * const engine = createEngine(schema);
 *
 * // Subscribe to state changes
 * const unsubscribe = engine.subscribe((state) => {
 *   console.log("Progress:", state.progressPercent + "%");
 * });
 *
 * // Set a value
 * engine.setValue("email", "user@example.com");
 *
 * // Navigate
 * engine.nextSection();
 *
 * // Submit
 * const result = await engine.submit();
 * ```
 *
 * @since 1.0.0
 */
export type FormEngine = {
  /** Returns the current immutable state snapshot. A new object reference is created on every change. */
  getState(): FormState;

  /**
   * Registers a listener that fires on every state change.
   * Compatible with React's `useSyncExternalStore`.
   *
   * @param listener - Callback receiving the new {@link FormState}.
   * @returns An unsubscribe function. Call it to stop receiving updates.
   */
  subscribe(listener: (state: FormState) => void): () => void;

  // ---- Navigation ----

  /**
   * Advances to the next visible section. Respects jump rules defined in
   * `section.onExit`.
   *
   * Returns `false` without moving when the section cannot be left: validation
   * failed, an async check is still in flight, or there is no next section.
   * `true` when it advanced.
   *
   * Declared `void` until 1.11.0, which made a refusal indistinguishable from
   * a success — the state manager always returned the boolean, the wrapper
   * discarded it. `nextQuestion()` already forwarded its result.
   */
  nextSection(): boolean;
  /**
   * Navigates to the previous section, using visited history so jump-logic
   * paths are respected.
   *
   * Returns `false` without moving when there is no previous section.
   */
  prevSection(): boolean;
  /**
   * Jumps directly to a section by ID. The section must be currently visible
   * (its `showIf` condition must evaluate to `true`). No-op for hidden sections.
   *
   * @param sectionId - The target section's `id`.
   */
  jumpTo(sectionId: string): void;

  /**
   * Advances to the next visible input question (for conversational mode).
   * Validates the current question before advancing. Automatically crosses
   * section boundaries. No-op if already on the last question.
   *
   * @returns `true` if navigation succeeded, `false` if blocked by validation or at the end.
   * @since 1.5.0
   */
  nextQuestion(): boolean;
  /**
   * Navigates to the previous visible input question (for conversational mode).
   * Automatically crosses section boundaries. No-op if on the first question.
   *
   * @returns `true` if navigation succeeded, `false` if already at the first question.
   * @since 1.5.0
   */
  prevQuestion(): boolean;
  /**
   * Whether the respondent may be on step `id` now: a question id in
   * conversational mode, a section id in stepped mode. True only if the step
   * is on their path (`state.footprint`), is still shown, and going forward
   * to it passes no step that is no longer valid. Classic mode has no steps,
   * so it is always false. Changes nothing.
   *
   * @since 2.0.0
   */
  canGoToStep(id: string): boolean;
  /**
   * Moves to step `id` if `canGoToStep(id)` allows it — the guard for a URL
   * that names a step. Returns `false` and changes nothing otherwise, so a
   * router can put the URL back to the current step.
   *
   * @since 2.0.0
   */
  goToStep(id: string): boolean;

  // ---- Values ----

  /**
   * Sets a single field's value. Triggers validation, recalculates dependent
   * calculated fields, updates scores, and notifies all subscribers.
   *
   * @param fieldId - The question's `id`.
   * @param value - The new value.
   * @throws If the engine has been destroyed.
   */
  setValue(fieldId: string, value: unknown): void;
  /**
   * Batch-sets multiple field values in a single update. More efficient than
   * calling {@link FormEngine.setValue | setValue} in a loop — triggers only one recompute cycle.
   *
   * @param values - Map of field IDs to their new values.
   */
  setValues(values: Record<string, unknown>): void;
  /**
   * Marks a field as touched (e.g., on blur). Triggers validation for
   * that field so errors appear after the user interacts with it.
   *
   * @param fieldId - The question's `id`.
   */
  touchField(fieldId: string): void;
  /**
   * Removes a field's value, errors, and touched state. Useful when
   * dynamically hiding fields that should not retain stale data.
   *
   * @param fieldId - The question's `id`.
   */
  clearField(fieldId: string): void;

  /**
   * Resets a single field to its initial value, clears errors, touched state, and warnings.
   *
   * @param fieldId - The question's `id`.
   * @since 1.4.0
   */
  resetField(fieldId: string): void;

  /**
   * Resets the entire form to its initial state — values, errors, touched,
   * warnings, submission status. Section navigation is preserved.
   *
   * @since 1.4.0
   */
  resetForm(): void;

  /**
   * Records that a field received focus. Stores a timestamp used for
   * analytics timing (time-to-complete per field).
   *
   * @param fieldId - The question's `id`.
   * @since 1.4.0
   */
  focusField(fieldId: string): void;

  // ---- Visibility & State Queries ----

  /** Returns all sections whose `showIf` condition evaluates to `true` (or have no condition). */
  getVisibleSections(): Section[];

  /**
   * Returns all visible input questions across all visible sections, in schema order.
   * Excludes structural fields (dividers, headers, etc.) and questions hidden by `showIf`.
   * Each entry includes the question, its parent section ID, and its global index.
   *
   * @since 1.5.0
   */
  getVisibleQuestions(): import("./navigation").VisibleQuestion[];
  /**
   * Returns the visible questions within a specific section.
   * Questions with a `showIf` that evaluates to `false` are excluded.
   *
   * @param sectionId - The section's `id`.
   * @returns Array of visible {@link Question} objects. Empty array if section not found.
   */
  getVisibleFields(sectionId: string): Question[];
  /**
   * Checks whether a field is currently required. Evaluates conditional
   * `required` expressions against the current form values.
   *
   * @param fieldId - The question's `id`.
   * @returns `true` if the field is required, `false` if optional or not found.
   */
  isFieldRequired(fieldId: string): boolean;
  /**
   * Checks whether a field is currently visible based on its `showIf` condition.
   *
   * @param fieldId - The question's `id`.
   * @returns `true` if visible (or has no condition), `false` if hidden or not found.
   */
  isFieldVisible(fieldId: string): boolean;
  /**
   * Checks whether a field is currently disabled. Evaluates conditional
   * `disabled` expressions against the current form values.
   *
   * @param fieldId - The question's `id`.
   * @returns `true` if disabled, `false` if enabled or not found.
   */
  isFieldDisabled(fieldId: string): boolean;
  /**
   * Checks whether a field is currently read-only. Evaluates conditional
   * `readonly` expressions against the current form values.
   * Read-only fields are submitted but not editable by the user.
   *
   * @param fieldId - The question's `id`.
   * @returns `true` if read-only, `false` if editable or not found.
   * @since 1.4.0
   */
  isFieldReadonly(fieldId: string): boolean;

  /**
   * Returns the current validation errors for a field.
   *
   * @param fieldId - The question's `id`.
   * @returns Array of error message strings, or `undefined` if no errors.
   */
  getFieldError(fieldId: string): string[] | undefined;

  /**
   * Returns the complete state of a single field — value, errors, touched,
   * visibility, disabled, required, and any warnings.
   *
   * @param fieldId - The question's `id`.
   * @returns A field state object with all computed properties.
   * @since 1.4.0
   */
  getFieldState(fieldId: string): {
    value: unknown;
    error: string[];
    touched: boolean;
    visible: boolean;
    disabled: boolean;
    readonly: boolean;
    required: boolean;
    warning?: string;
  };

  /**
   * Returns a map of field IDs whose current value differs from the initial value.
   * Includes fields that were removed (value becomes `undefined`).
   *
   * @returns Map of changed field IDs to their current values.
   * @since 1.4.0
   */
  getChangedFields(): Record<string, unknown>;

  // ---- Drafts ----

  /** Persists the current form state as a draft using localStorage and/or the configured {@link DraftAdapter}. */
  saveDraft(): Promise<void>;
  /**
   * Loads a previously saved draft and restores form values, section position, and visited history.
   *
   * @returns `true` if a draft was found and restored, `false` if no draft exists or it expired.
   */
  loadDraft(): Promise<boolean>;
  /** Deletes any saved draft from localStorage and the configured {@link DraftAdapter}. */
  clearDraft(): void;

  // ---- Validation & Submission ----

  /** Synchronously validates all visible fields across all visible sections. */
  validate(): ValidationResult;
  /**
   * Synchronously validates all visible fields within a single section.
   *
   * @param sectionId - The section's `id`.
   * @returns Validation result. Returns `{ valid: true }` if the section is not found.
   */
  validateSection(sectionId: string): ValidationResult;
  /**
   * Validates the entire form, then runs the submission pipeline.
   * Sends the response to the `onSubmit` callback or all registered adapters.
   * On success, clears any saved draft and marks the form as submitted.
   *
   * @returns The submission result with per-adapter outcomes.
   * @throws If the engine has been destroyed.
   */
  submit(): Promise<SubmitResult>;

  /**
   * Merges additional props into a field's `customProps` at runtime.
   * Useful for injecting data (e.g., a Stripe `clientSecret`) into a field
   * after engine creation without losing form state.
   *
   * @param fieldId - The question's `id`.
   * @param props - Key-value pairs to merge into the field's `customProps`.
   */
  updateFieldCustomProps(fieldId: string, props: Record<string, unknown>): void;

  // ---- Schema Lookups ----

  /** Returns the validated schema the engine was created with. */
  getSchema(): FormEngineSchema;
  /**
   * Finds a section by ID.
   *
   * @param sectionId - The section's `id`.
   * @returns The {@link Section} object, or `undefined` if not found.
   */
  getSectionById(sectionId: string): Section | undefined;
  /**
   * Finds a question by ID across all sections.
   *
   * @param questionId - The question's `id`.
   * @returns The {@link Question} object, or `undefined` if not found.
   */
  getQuestionById(questionId: string): Question | undefined;

  /**
   * Fills in `{{field}}` and `{{field|fallback}}` from the visible answers.
   * Pass `escape` (`escapeMarkdown`, `escapeHtml`) for text in that format.
   * @since 2.0.0
   */
  interpolate(text: string, options?: InterpolateOptions): string;

  // ---- Lifecycle ----

  /**
   * Destroys the engine instance. After calling this, all mutating methods
   * (`setValue`, `submit`, etc.) will throw. Subscriptions stop firing.
   * Call this when unmounting your form component to allow garbage collection.
   */
  destroy(): void;
};

/**
 * Creates a new form engine instance from a schema definition.
 *
 * The engine validates the schema at creation time (throws {@link FormEngineSchemaError}
 * on invalid schemas), resolves prefill values, initializes navigation, and sets up
 * draft management. The returned {@link FormEngine} object is the primary API for
 * interacting with the form at runtime.
 *
 * @param schema - (2.0: already validated by createEngine or createFlowEngine) A {@link FormEngineSchema} defining the form structure, fields, and behavior.
 * @param options - Optional {@link EngineOptions} for callbacks, adapters, initial values, and custom validators.
 * @returns A fully initialized {@link FormEngine} instance.
 *
 * @throws `FormEngineSchemaError` if the schema is invalid (missing required fields, structural violations, etc.).
 *
 * @example
 * ```typescript
 * import { createEngine } from "@squaredr/fieldcraft";
 *
 * const engine = createEngine(schema, {
 *   onSubmit: async (response) => {
 *     await saveToDatabase(response);
 *   },
 * });
 *
 * // Use with React via useSyncExternalStore
 * const state = useSyncExternalStore(engine.subscribe, engine.getState);
 * ```
 *
 * @since 1.0.0
 */
export function buildEngine(schema: FormEngineSchema, options?: EngineOptions): FormEngine {

  // Build lookup maps
  const sectionMap = new Map<string, Section>();
  const questionMap = new Map<string, Question>();
  const questionSectionMap = new Map<string, string>();

  for (const section of schema.sections) {
    sectionMap.set(section.id, section);
    for (const question of section.questions) {
      questionMap.set(question.id, question);
      questionSectionMap.set(question.id, section.id);
    }
  }

  // Create validator registry
  const validatorRegistry = createValidatorRegistry(options?.validators, options?.asyncValidators, options?.messages);

  // Resolve prefill values
  const prefilled = resolvePrefill(schema, options?.prefillValues, schema.settings?.prefill);
  const initialValues = { ...prefilled, ...(options?.initialValues ?? {}) };

  // Session token: in a browser with drafts allowed, one kept per form, so a
  // reload finds its draft; otherwise a new one per engine.
  const draftsOn = schema.settings?.allowDraftSave !== false;
  const keptToken = !options?.sessionToken && draftsOn && hasLocalStorage();
  const sessionToken =
    options?.sessionToken ?? (keptToken ? stableSessionToken(schema.id) : generateSessionToken());

  // Track form start time
  const startedAt = Date.now();

  // Create analytics emitter
  const analytics = createAnalyticsEmitter(schema.id, options?.onEvent);
  let hasStarted = false;
  // The id of a submission not yet delivered, kept while its answers are
  // unchanged so a resubmit after a failure is recognisably the same one.
  let pendingSubmission: { id: string; answers: string } | undefined;

  // Create state manager
  const stateManager = createStateManager({
    schema,
    initialValues,
    validatorRegistry,
    onStateChange: options?.onStateChange,
    onSectionChange: options?.onSectionChange,
    onFieldChange: options?.onFieldChange,
  });

  // Create draft manager
  const draftManager = createDraftManager({
    schemaId: schema.id,
    sessionToken,
    storage: schema.settings?.draftStorage ?? "local",
    ttlHours: schema.settings?.draftTtlHours ?? 72,
    draftAdapter: options?.draftAdapter,
    autoSaveIntervalMs: options?.autoSaveIntervalMs,
    schemaVersion: schema.version,
    omitFieldIds: sensitiveFieldIds(schema.sections),
  });

  // Normalize adapters to array
  const adapters: SubmitAdapter[] = options?.adapters
    ? Array.isArray(options.adapters)
      ? options.adapters
      : [options.adapters]
    : [];

  // Check for existing draft
  const draftInfo = draftManager.getDraftInfo();
  if (draftsOn && draftInfo.hasDraft) {
    stateManager.setDraftState(true, draftInfo.savedAt);
  }
  // A found draft is kept as it is until it is resumed or discarded.
  let draftPending = draftsOn && draftInfo.hasDraft;


  // Cleanup tracking
  let destroyed = false;

  function assertNotDestroyed(): void {
    if (destroyed) throw new Error("FormEngine has been destroyed");
  }

  // ---- Build the engine object ----

  /**
   * Runs every visible field's async validators as the submit gate.
   *
   * Fails CLOSED, unlike the blur path: a validator that throws leaves its
   * claim unverified, and passing an unverified value silently is exactly the
   * bug this replaces. The message is deliberately generic — raw endpoint text
   * reaches the consumer through `onSubmitError`, never the respondent.
   */
  async function runAllAsyncValidators(): Promise<{ ok: true } | { ok: false; error: string }> {
    const st = stateManager.getState();
    const fields: Question[] = [];
    for (const sectionId of st.visibleSectionIds) {
      for (const q of engine.getVisibleFields(sectionId)) {
        if (q.validation?.some((r) => r.type === "async")) fields.push(q);
      }
    }
    if (fields.length === 0) return { ok: true };

    try {
      const results = await Promise.all(
        fields.map(async (q) => {
          const value = stateManager.getState().values[q.id];
          // A blur check already answered for this exact value — reuse it
          // rather than asking the server the same question twice.
          const cached = stateManager.getVerifiedAsync(q.id, value);
          if (cached) return { id: q.id, errors: cached };
          return {
            id: q.id,
            errors: await validateFieldAsync(q, value, validatorRegistry, stateManager.getState().activeValues),
          };
        }),
      );
      const failed = results.filter((r) => r.errors.length > 0);
      if (failed.length > 0) {
        stateManager.setFieldErrors(
          Object.fromEntries(failed.map((r) => [r.id, r.errors])),
        );
        return {
          ok: false,
          error: `Validation failed: ${failed.length} field(s) with errors`,
        };
      }
      return { ok: true };
    } catch {
      return {
        ok: false,
        error: "Could not complete validation. Please try again.",
      };
    }
  }

  /**
   * What a submission carries: only answers on the respondent's final path.
   * Answers on a branch they left stay in state (changing back restores them,
   * drafts keep them) but are not sent. Values that belong to no question,
   * such as extra prefill keys, pass through. Scores follow the answers.
   */
  function onFinalPath(state: FormState) {
    const mode = schema.settings?.displayMode ?? "stepped";
    const keep = stateManager.navigation.pathQuestionIds(
      state.activeValues,
      mode,
      state.footprint,
      state.footprintIndex,
    );
    const sent = (id: string) => keep.has(id) || !stateManager.navigation.isQuestion(id);
    const values = Object.fromEntries(Object.entries(state.values).filter(([id]) => sent(id)));
    const scores = Object.fromEntries(Object.entries(state.scores).filter(([id]) => sent(id)));
    const totalScore =
      state.totalScore === undefined
        ? undefined
        : Object.values(scores).reduce((sum, score) => sum + score, 0);
    return { values, scores, totalScore };
  }

  const engine: FormEngine = {
    getState() {
      return stateManager.getState();
    },

    subscribe(listener) {
      return stateManager.subscribe(listener);
    },

    nextSection() {
      const prevState = stateManager.getState();
      const advanced = stateManager.nextSection();
      const newState = stateManager.getState();
      if (newState.currentSectionId !== prevState.currentSectionId) {
        analytics.sectionComplete(prevState.currentSectionId, prevState.currentSectionIndex);
      }
      return advanced;
    },

    prevSection() {
      return stateManager.prevSection();
    },

    jumpTo(sectionId) {
      stateManager.jumpTo(sectionId);
    },

    nextQuestion() {
      return stateManager.nextQuestion();
    },

    prevQuestion() {
      return stateManager.prevQuestion();
    },

    canGoToStep(id) {
      return stateManager.canGoToStep(id);
    },

    goToStep(id) {
      return stateManager.goToStep(id);
    },

    setValue(fieldId, value) {
      assertNotDestroyed();
      if (!hasStarted) {
        hasStarted = true;
        analytics.formStart(fieldId);
      }
      stateManager.setValue(fieldId, value);
    },

    setValues(values) {
      stateManager.setValues(values);
    },

    touchField(fieldId) {
      stateManager.touchField(fieldId);
      // Emit field complete with duration if we have a focus timestamp
      const focusTs = stateManager.getState().focusTimestamps[fieldId];
      const durationMs = focusTs ? Date.now() - focusTs : undefined;
      analytics.fieldComplete(fieldId, durationMs);
    },

    clearField(fieldId) {
      stateManager.clearField(fieldId);
    },

    resetField(fieldId) {
      stateManager.resetField(fieldId);
    },

    resetForm() {
      pendingSubmission = undefined;
      stateManager.resetForm();
    },

    focusField(fieldId) {
      stateManager.focusField(fieldId);
      analytics.fieldFocus(fieldId);
    },

    getVisibleSections() {
      const state = stateManager.getState();
      return schema.sections.filter((s) => !s.showIf || evaluate(s.showIf, state.activeValues));
    },

    getVisibleQuestions() {
      const state = stateManager.getState();
      return stateManager.navigation.getVisibleQuestions(state.activeValues);
    },

    getVisibleFields(sectionId) {
      const section = sectionMap.get(sectionId);
      if (!section) return [];
      const state = stateManager.getState();
      return section.questions.filter((q) => !q.showIf || evaluate(q.showIf, state.activeValues));
    },

    isFieldRequired(fieldId) {
      const question = questionMap.get(fieldId);
      if (!question) return false;
      if (typeof question.required === "boolean") return question.required;
      if (question.required) {
        const state = stateManager.getState();
        return evaluate(question.required as ConditionExpression, state.activeValues);
      }
      return false;
    },

    isFieldVisible(fieldId) {
      const question = questionMap.get(fieldId);
      if (!question) return false;
      if (!question.showIf) return true;
      const state = stateManager.getState();
      return evaluate(question.showIf, state.activeValues);
    },

    isFieldDisabled(fieldId) {
      const question = questionMap.get(fieldId);
      if (!question) return false;
      if (typeof question.disabled === "boolean") return question.disabled;
      if (question.disabled) {
        const state = stateManager.getState();
        return evaluate(question.disabled as ConditionExpression, state.activeValues);
      }
      return false;
    },

    isFieldReadonly(fieldId) {
      const question = questionMap.get(fieldId);
      if (!question) return false;
      if (typeof question.readonly === "boolean") return question.readonly;
      if (question.readonly) {
        const state = stateManager.getState();
        return evaluate(question.readonly as ConditionExpression, state.activeValues);
      }
      return false;
    },

    getFieldError(fieldId) {
      const state = stateManager.getState();
      const errors = state.errors[fieldId];
      return errors && errors.length > 0 ? errors : undefined;
    },

    getFieldState(fieldId) {
      return stateManager.getFieldState(fieldId);
    },

    getChangedFields() {
      return stateManager.getChangedFields();
    },

    async saveDraft() {
      const state = stateManager.getState();
      await draftManager.save({
        values: state.values,
        currentSectionId: state.currentSectionId,
        visitedSectionIds: state.visitedSectionIds,
        footprint: [...state.footprint],
        footprintIndex: state.footprintIndex,
        savedAt: new Date().toISOString(),
      });
      stateManager.setDraftState(true, new Date().toISOString());
      analytics.draftSave();
    },

    async loadDraft() {
      const snapshot = await draftManager.load(options?.draftMigrations);
      if (!snapshot) return false;
      stateManager.restoreFromDraft(
        snapshot.values,
        snapshot.currentSectionId,
        snapshot.visitedSectionIds,
        { footprint: snapshot.footprint, footprintIndex: snapshot.footprintIndex },
      );
      stateManager.setDraftState(true, snapshot.savedAt);
      draftPending = false;
      analytics.draftResume();
      return true;
    },

    clearDraft() {
      draftManager.clear();
      draftPending = false;
      stateManager.setDraftState(false);
    },

    validate() {
      const state = stateManager.getState();
      const result = validateAll(schema, state.activeValues, validatorRegistry);
      options?.onValidationComplete?.(result);
      if (!result.valid) {
        for (const [fieldId, errors] of Object.entries(result.errors)) {
          analytics.validationError(fieldId, errors.length);
        }
      }
      return result;
    },

    validateSection(sectionId) {
      const section = sectionMap.get(sectionId);
      if (!section) {
        return { valid: true, errors: {} };
      }
      const state = stateManager.getState();
      const result = runValidateSection(section, state.activeValues, validatorRegistry);
      options?.onValidationComplete?.(result);
      return result;
    },

    async submit() {
      assertNotDestroyed();

      // Already in flight - refuse eather than POST the response twice.
      if (stateManager.getState().isSubmitting) {
        return {
          success: false,
          adapterResults: [
            {
              adapterName: "guard",
              success: false,
              error: "Submission already in progress",
            },
          ],
        };
      }

      stateManager.setSubmitAttempted();

      // Let any blur-triggered check finish first. Without this a submit that
      // lands while a blur check is open duplicates the request for the same
      // field, and the gate below asks the server something it is already
      // being asked.
      await stateManager.settleAsyncValidation();

      // Validate all (synchronous rules)
      const validation = engine.validate();
      if (!validation.valid) {
        return {
          success: false,
          adapterResults: [
            {
              adapterName: "validation",
              success: false,
              error: `Validation failed: ${Object.keys(validation.errors).length} field(s) with errors`,
            },
          ],
        };
      }

      // Async rules are the gate, so they run here even for fields the
      // respondent never blurred. Unlike on blur, this path fails CLOSED: a
      // validator that throws leaves the claim unverified, and letting an
      // unverified value through silently is the failure mode this whole item
      // exists to remove.
      const asyncResult = await runAllAsyncValidators();
      if (!asyncResult.ok) {
        return {
          success: false,
          adapterResults: [
            {
              adapterName: "validation",
              success: false,
              error: asyncResult.error,
            },
          ],
        };
      }

      stateManager.setSubmitting(true);

      const state = stateManager.getState();

      // Build response
      const metadata = {
        ...schema.metadata,
        ...options?.metadata,
      };
      const answers = onFinalPath(state);
      const answersKey = JSON.stringify(answers.values);
      if (pendingSubmission?.answers !== answersKey) {
        pendingSubmission = { id: generateSessionToken(), answers: answersKey };
      }
      const response: FormResponse = {
        responseId: pendingSubmission.id,
        schemaId: schema.id,
        schemaVersion: schema.version,
        submittedAt: new Date().toISOString(),
        sessionToken,
        values: answers.values,
        scores: Object.keys(answers.scores).length > 0 ? answers.scores : undefined,
        totalScore: answers.totalScore,
        completionTimeMs: Date.now() - startedAt,
        metadata: Object.keys(metadata).length > 0 ? metadata : undefined,
      };

      // Run beforeSubmit hook
      let finalResponse = response;
      if (options?.beforeSubmit) {
        const hookResult = await options.beforeSubmit(response);
        if (hookResult === false) {
          stateManager.setSubmitting(false);
          return {
            success: false,
            adapterResults: [
              {
                adapterName: "beforeSubmit",
                success: false,
                error: "Submission cancelled by beforeSubmit hook",
              },
            ],
          };
        }
        if (hookResult && typeof hookResult === "object") {
          finalResponse = hookResult;
        }
      }

      // Run submission pipeline
      const result = await runSubmission(finalResponse, adapters, options?.onSubmit);

      if (result.success) {
        pendingSubmission = undefined;
        stateManager.setSubmitted(true);
        // Clear draft on successful submission; the next visit starts fresh.
        draftManager.clear();
        if (keptToken) {
          forgetSessionToken(schema.id);
        }
        stateManager.setDraftState(false);
        analytics.formSubmit(Date.now() - startedAt, Object.keys(state.values).length);
      } else {
        const failedAdapters = result.adapterResults
          .filter((r) => !r.success)
          .map((r) => r.error)
          .join("; ");
        stateManager.setSubmitted(false, failedAdapters);
      }

      return result;
    },

    updateFieldCustomProps(fieldId, props) {
      const question = questionMap.get(fieldId);
      if (!question) return;
      question.customProps = { ...question.customProps, ...props };
      // Notify subscribers so React re-renders with updated field data
      stateManager.notify();
    },

    getSchema() {
      return schema;
    },

    getSectionById(sectionId) {
      return sectionMap.get(sectionId);
    },

    getQuestionById(questionId) {
      return questionMap.get(questionId);
    },

    interpolate(text, interpolateOptions) {
      return interpolateText(text, stateManager.getState().activeValues, questionMap, {
        ...interpolateOptions,
        formatValue: options?.formatValue,
      });
    },

    /**
     * Tears down the engine: stops auto-save timers, clears subscriptions.
     * MUST be called when the form is unmounted or discarded.
     * Failure to call destroy() when autoSaveIntervalMs is set will leak timers.
     */
    destroy() {
      destroyed = true;
      draftManager.stopAutoSave();
      stateManager.clearSubscribers();
    },
  };

  // Drafts save on a timer (autoSaveIntervalMs), or else a second after the
  // last change wherever they can be stored; never over a pending draft.
  const snapshotNow = (): DraftSnapshot | null => {
    if (draftPending || destroyed) {
      return null;
    }
    const state = stateManager.getState();
    return {
      values: state.values,
      currentSectionId: state.currentSectionId,
      visitedSectionIds: state.visitedSectionIds,
      footprint: [...state.footprint],
      footprintIndex: state.footprintIndex,
      savedAt: new Date().toISOString(),
      schemaVersion: schema.version,
    };
  };
  const storage = schema.settings?.draftStorage ?? "local";
  const canStore =
    (storage !== "server" && hasLocalStorage()) || (storage !== "local" && !!options?.draftAdapter);
  if (draftsOn && options?.autoSaveIntervalMs && options.autoSaveIntervalMs > 0) {
    draftManager.startAutoSave(snapshotNow);
  } else if (draftsOn && canStore) {
    let lastValues = stateManager.getState().values;
    let saveTimer: ReturnType<typeof setTimeout> | undefined;
    stateManager.subscribe((state) => {
      if (state.values === lastValues || state.isSubmitted) {
        return;
      }
      lastValues = state.values;
      clearTimeout(saveTimer);
      saveTimer = setTimeout(() => {
        const snapshot = snapshotNow();
        if (snapshot && !stateManager.getState().isSubmitted) {
          draftManager.save(snapshot).catch(() => {});
        }
      }, 1000);
    });
  }

  // Emit form view event
  analytics.formView();

  // Telemetry (opt-in, non-blocking, fire-and-forget)
  if (isTelemetryEnabled(options?.telemetry)) {
    const telemetryData = collectTelemetryData(schema, options);
    sendTelemetryEvent(telemetryData);
  }

  return engine;
}
