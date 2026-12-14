import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type {
  FormEngineSchema,
  FormEngineTheme,
  SubmitAdapter,
  FormResponse,
  FormState,
  CustomValidator,
  AsyncValidator,
  FormEngine,
  AnalyticsAdapter,
  DraftAdapter,
  DraftSnapshot,
  FieldCraftEvent,
  SubmitErrorDetail,
  LeanEngine,
  ValidationMessagesInput,
} from "@squaredr/fieldcraft";
import { useEngine } from "../hooks/useEngine";
import { useContentStatus, useEngineState } from "../hooks/useEngineState";
import { StepPlaceholder } from "./StepPlaceholder";
import { FormEngineThemeProvider, useTheme } from "../theme/ThemeProvider";
import { useFieldComponents } from "../registry/use-field-components";
import { ReferenceDataProvider, type AddressLookup, type ReferenceData } from "../data/ReferenceDataContext";
import { EngineContext } from "../engine/EngineContext";
import { getPart, loadPart, useParts, type PartName } from "../registry/lazy-parts";
import type { FieldRegistry } from "../registry/field-registry";
import { SectionRenderer } from "./SectionRenderer";
import { ProgressBar } from "./ProgressBar";
import { FormHeader } from "./FormHeader";
import { MessagesProvider, useText } from "../messages/MessagesContext";
import type { MessagesInput } from "../messages/default-messages";
import { StepFrame } from "./StepFrame";
import { navClass, type StickyNav } from "../utils/nav-class";
import { InterpolationProvider, type Fill } from "../interpolation/InterpolationContext";
import {
  SlotsProvider,
  useSlots,
  type AsideSlotProps,
  type LoadingSlotProps,
  type Slots,
  type StepperSlotProps,
} from "../slots/SlotsContext";
import { SkeletonField } from "./SkeletonField";
import { LoadingProvider, useFormLoading, type FormLoading } from "../loading/LoadingContext";
import { useLoadingPhase } from "../hooks/useLoadingPhase";
import { translate } from "../messages/default-messages";
import { chapters as chapterInfo, reviewSections, stepList, stepNavigation, stepProgress } from "../utils/steps";
import { useChoiceKeys } from "../hooks/useChoiceKeys";
import type { AutoAdvance } from "../utils/auto-advance";
import { NavigationButtons } from "./NavigationButtons";
import { ErrorSummary } from "./ErrorSummary";
import { SubmitErrorNotice } from "./SubmitErrorNotice";
import { FormActionsProvider } from "./FormActionsContext";
import { CompletionScreen } from "./CompletionScreen";
import { DraftResumePrompt } from "./DraftResumePrompt";
import { FormErrorBoundary } from "./FormErrorBoundary";
import {
  FieldRegistryProvider,
  type UnsupportedFieldHandler,
} from "../registry/FieldRegistryContext";
import { ClassicModeRenderer } from "./ClassicModeRenderer";
import { cn } from "../utils/cn";
import { frameStyle, resolveLayout, type Layout, type LayoutInput } from "../layouts/layout";
import type { Placement } from "../layouts/placement";
import { LayoutProvider } from "../layouts/LayoutContext";

export type FormEngineRendererProps = {
  schema: FormEngineSchema;

  // Submission
  adapters?: SubmitAdapter | SubmitAdapter[];
  onSubmit?: (response: FormResponse) => void | Promise<void>;

  // Theme
  theme?: FormEngineTheme;
  className?: string;

  /** How the form is framed: a preset name (`"card"`, the default) or part of a layout. */
  layout?: LayoutInput;

  /**
   * Text the renderer shows: some keys (`{ "nav.next": "Weiter" }`), or a
   * function that returns `undefined` to keep the English default.
   */
  messages?: MessagesInput;

  /**
   * Reference lists for fields that use them, from `@squaredr/fieldcraft/data`:
   * `data={{ countries: COUNTRIES }}`. Without it those fields still work, from
   * what the browser knows (see the country and phone fields).
   */
  data?: ReferenceData;

  /**
   * Your address service: given a country and a complete postcode, it returns
   * the city (and state) to fill in. Called by the address field only; never
   * by FieldCraft on its own.
   */
  addressLookup?: AddressLookup;

  /**
   * A saved draft found when the form opens: `"ask"` (the default) offers
   * Resume or Start over; `"auto"` resumes it without asking.
   */
  resumeDraft?: "ask" | "auto";

  /** Your own components for the UI around the fields: `Header`, `Navigation`, `ChoiceKey`, `Notice`. */
  slots?: Partial<Slots>;

  // Components
  components?: FieldRegistry;

  /**
   * Called when the schema names a field type with no registered component.
   * The field renders nothing in production, so this is how a consumer
   * learns about it — log it, report it, or surface it in their own UI.
   */
  onUnsupportedField?: UnsupportedFieldHandler;

  // Pre-fill
  prefill?: Record<string, unknown>;
  initialValues?: Record<string, unknown>;

  // Callbacks
  onSectionChange?: (sectionId: string, index: number) => void;
  onFieldChange?: (fieldId: string, value: unknown) => void;
  onReady?: (engine: FormEngine) => void;
  onValidationError?: (errors: Record<string, string[]>) => void;
  /**
   * Called when a submission fails for a reason the respondent cannot fix —
   * a delivery failure, or a `beforeSubmit` hook that returned `false`.
   * Validation failures go to `onValidationError` instead.
   *
   * Return `false` to suppress the built-in message and present your own,
   * mirroring the `beforeSubmit` convention. Returning nothing logs/handles
   * the error while keeping the default message, which is the common case.
   */
  onSubmitError?: (detail: SubmitErrorDetail) => void | false;
  /**
   * Overrides the built-in delivery-failure message. Provided for translation;
   * it must stay safe to show a respondent, so never pass raw adapter text.
   */
  submitErrorLabel?: string;
  onStateChange?: (state: FormState) => void;

  // Draft
  sessionToken?: string;
  draftAdapter?: DraftAdapter;
  autoSaveIntervalMs?: number;
  draftMigrations?: Record<string, (draft: DraftSnapshot) => DraftSnapshot>;

  // Submission hooks & analytics
  beforeSubmit?: (response: FormResponse) => FormResponse | false | Promise<FormResponse | false>;
  analytics?: AnalyticsAdapter;
  onEvent?: (event: FieldCraftEvent) => void;
  metadata?: Record<string, unknown>;

  // Custom validators
  validators?: Record<string, CustomValidator>;
  /**
   * Anonymous usage data from the engine, which runs only outside a browser
   * (a server render). `false` turns it off; see the README's Telemetry.
   */
  telemetry?: boolean;
  asyncValidators?: Record<string, AsyncValidator>;

  // Labels
  prevLabel?: string;
  nextLabel?: string;
  submitLabel?: string;

  // Accessibility
  autoFocus?: boolean;

  // Conversational mode
  autoAdvance?: AutoAdvance;

  /** When true, built-in navigation buttons are hidden. Use `onReady` to get
   *  the engine instance, then call `engine.nextSection()`,
   *  `engine.prevSection()`, `engine.submit()` from your own UI.
   *  Pair with `onStateChange` to read `canGoNext`, `canGoPrev`,
   *  `isSubmitting`, `currentSectionIndex`, `totalVisibleSections`, etc. */
  hideNavigation?: boolean;
};

/** Everything about drawing the form; the engine itself comes in as `engine`. */
export type FormRendererProps = { engine: FormEngine } & Pick<
  FormEngineRendererProps,
  | "theme"
  | "className"
  | "layout"
  | "messages"
  | "data"
  | "addressLookup"
  | "resumeDraft"
  | "slots"
  | "components"
  | "onUnsupportedField"
  | "onReady"
  | "onValidationError"
  | "onSubmitError"
  | "submitErrorLabel"
  | "prevLabel"
  | "nextLabel"
  | "submitLabel"
  | "autoFocus"
  | "autoAdvance"
  | "hideNavigation"
>;

/**
 * The one-liner: creates the engine from `schema` and the engine options,
 * then draws it with `FormRenderer`. Kept under its 1.x name for migration;
 * `Form` is the 2.0 name. For control over the engine, use `useEngine` and
 * `<FormRenderer engine>` instead.
 */
export function FormEngineRenderer({
  schema,
  adapters,
  onSubmit,
  prefill,
  initialValues,
  onSectionChange,
  onFieldChange,
  onStateChange,
  sessionToken,
  draftAdapter,
  autoSaveIntervalMs,
  draftMigrations,
  beforeSubmit,
  analytics,
  onEvent,
  metadata,
  validators,
  asyncValidators,
  telemetry,
  ...ui
}: FormEngineRendererProps) {
  const engine = useEngine(schema, {
    adapters,
    onSubmit,
    prefillValues: prefill,
    initialValues,
    onSectionChange,
    onFieldChange,
    onStateChange,
    validators,
    asyncValidators,
    sessionToken,
    draftAdapter,
    autoSaveIntervalMs,
    draftMigrations,
    beforeSubmit,
    analytics,
    onEvent,
    metadata,
    ...(telemetry !== undefined && { telemetry }),
    // One messages for the whole form: the engine reads its validation keys
    // (required, min…), the renderer its own (nav.next…); they never collide.
    ...(ui.messages !== undefined && { messages: ui.messages as ValidationMessagesInput }),
  });
  return <FormRenderer engine={engine} {...ui} />;
}

/** The one-liner's 2.0 name. */
export const Form = FormEngineRenderer;

/**
 * Draws an engine it is given (from `useEngine`, `createEngine`, or the lean
 * `createFlowEngine`) and never owns it: the caller keeps the real engine,
 * with every method. A lean engine's step shows a fixed-size placeholder
 * until its text arrives, and a Retry if loading fails.
 */
export function FormRenderer({
  engine,
  theme,
  className,
  layout,
  messages,
  data,
  addressLookup,
  resumeDraft = "ask",
  slots,
  components,
  onUnsupportedField,
  onReady,
  onValidationError,
  onSubmitError,
  submitErrorLabel,
  prevLabel,
  nextLabel,
  submitLabel,
  autoFocus,
  autoAdvance,
  hideNavigation,
}: FormRendererProps) {
  const state = useEngineState(engine);
  const contentStatus = useContentStatus(engine);
  const schema = engine.getSchema();
  const displayMode = schema.settings?.displayMode ?? "stepped";
  const finalSubmitLabel = submitLabel ?? schema.settings?.submitButton?.label;
  const frame = resolveLayout(layout, {
    theme: theme?.layout,
    hideNavigation,
    showProgress: schema.settings?.showProgress,
    displayMode,
  });
  const noNavigation = frame.navigation === "none";
  const stickyNav: StickyNav =
    frame.navigation === "sticky" ? true : frame.navigation === "responsive" ? "phone" : false;
  const pinnedHeader = frame.header === "pinned";
  const chapters = frame.header === "chapters";
  const formRef = useRef<HTMLFormElement>(null);
  useChoiceKeys(formRef, frame.keys);
  const bodyProgress = pinnedHeader || chapters ? "none" : frame.progress;
  const backLabel = prevLabel ?? schema.settings?.navigation?.backLabel;
  const fill = useCallback<Fill>(
    (text, options) => engine.interpolate(text, options),
    // A new function when answers change, so everything filling text redraws.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [engine, state.activeValues],
  );
  // settings.review: the last step opens a review; Submit only from there.
  const review = schema.settings?.review === true;
  const [reviewing, setReviewing] = useState(false);
  const [returnToReview, setReturnToReview] = useState(false);
  const reviewLabel = review
    ? translate(messages, returnToReview ? "review.return" : "review.open")
    : undefined;

  const chapterNow = { ...chapterInfo(engine, state), title: fill(chapterInfo(engine, state).title ?? "") || undefined };
  const currentSection = schema.sections.find((s) => s.id === state.currentSectionId);
  const steps = frame.shell === "stepper" ? stepList(engine, state) : null;
  const stepperPanel: StepperSlotProps | null = steps
    ? {
        ...steps,
        steps: steps.steps.map((s) => ({
          ...s,
          status: reviewing && s.status === "current" ? "done" : s.status,
          title: s.title && fill(s.title),
          pending: (engine as Partial<LeanEngine>).hasContent?.(s.id) === false,
        })),
        displayMode: displayMode as StepperSlotProps["displayMode"],
        reviewing,
      }
    : null;
  const splitPanel: AsideSlotProps | null =
    frame.shell === "split" && frame.aside !== "none"
      ? {
          show: frame.aside,
          intro:
            displayMode === "classic"
              ? undefined
              : {
                  title: chapterNow.title,
                  description: currentSection?.description ? fill(currentSection.description) : undefined,
                },
          chapters: {
            ...chapterNow,
            sections: chapterNow.sections.map((s) => ({
              ...s,
              title: s.title && fill(s.title),
              pending: (engine as Partial<LeanEngine>).hasContent?.(s.id) === false,
            })),
          },
          displayMode: displayMode as AsideSlotProps["displayMode"],
        }
      : null;

  // Notify parent when engine is ready
  useEffect(() => {
    onReady?.(engine);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // A saved draft found on load: ask (the default), or resume it at once.
  const [showDraftPrompt, setShowDraftPrompt] = useState(false);
  useEffect(() => {
    if (!state.hasDraft) return;
    if (resumeDraft === "auto") {
      void engine.loadDraft();
    } else {
      setShowDraftPrompt(true);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Built-in fields load when the form needs them (REACT-17).
  const fields = useFieldComponents(schema, components);
  const registry = fields.registry;
  // The renderer's own pieces this form uses load in the same wave; nothing is
  // drawn until they are in, so a skeleton never shows outside its frame.
  const partNames: PartName[] = [];
  if (displayMode === "conversational") partNames.push("conversational");
  if (frame.shell === "stepper") partNames.push("stepper");
  if (frame.shell === "split") partNames.push("split");
  if (chapters && displayMode !== "classic" && !slots?.Header) partNames.push("chapters");
  if (review) partNames.push("review");
  const parts = useParts(partNames);
  const fieldsPending = fields.status !== "ready";
  useEffect(() => {
    if (fieldsPending) loadPart("skeleton").catch(() => {});
  }, [fieldsPending]);
  const framed = parts.status === "ready";
  const ready = contentStatus === "ready" && framed && fields.status === "ready";
  const waiting =
    contentStatus !== "ready"
      ? { status: contentStatus, retry: () => (engine as Partial<LeanEngine>).retryContent?.() }
      : parts.status !== "ready"
        ? { status: parts.status, retry: parts.retry }
        : fields.status !== "ready"
          ? { status: fields.status, retry: fields.retry }
          : null;
  const loadingReason: "content" | "fields" | null =
    contentStatus !== "ready" ? "content" : !framed || fields.status !== "ready" ? "fields" : null;
  const Chapter = getPart("chapters");
  const SplitShell = getPart("split") ?? PassFrame;
  const StepperShell = getPart("stepper") ?? PassFrame;
  const Review = getPart("review");
  const loadingAnimation = frame.loading?.animation ?? "shimmer";
  const phase = useLoadingPhase(
    waiting?.status === "loading",
    loadingReason,
    cssTimeMs(frame.loading?.delay, 150),
    cssTimeMs(frame.loading?.minDuration, 400),
  );
  // While loading (and while a shown skeleton has its minimum time), the real
  // step is drawn with every field as its skeleton.
  const skeleton = phase.loading && waiting?.status !== "error" && !slots?.Loading;
  const drawRegistry = skeleton ? skeletonRegistry(schema) : registry;
  const loading: FormLoading = {
    status: phase.loading && waiting?.status !== "error" ? "loading" : waiting?.status === "error" ? "error" : "ready",
    reason: phase.reason,
    retry: waiting?.retry ?? (() => {}),
    shown: phase.shown,
  };

  /**
   * Set when a submission fails for a reason the respondent cannot fix, and
   * the consumer did not take over by returning `false`. Drives the fallback
   * message — deliberately a fixed string, never `state.submitError`, which
   * carries raw adapter text (hostnames, ports) that must not reach a
   * respondent.
   */
  const [showSubmitError, setShowSubmitError] = useState(false);

  const handleSubmit = useCallback(async () => {
    setShowSubmitError(false);

    const result = await engine.submit();
    if (result.success) return;

    // A failure is only the respondent's to fix if validation found something.
    const validation = engine.validate();
    if (!validation.valid) {
      onValidationError?.(validation.errors);
      return;
    }

    // Input was fine, so the submission itself failed. A `beforeSubmit` hook
    // returning false is a deliberate stop rather than an error, so it is
    // reported but never shown as a failure to the respondent.
    const cancelled = result.adapterResults.some(
      (r) => !r.success && r.adapterName === "beforeSubmit",
    );
    const detail: SubmitErrorDetail = {
      kind: cancelled ? "cancelled" : "delivery",
      message: result.adapterResults
        .filter((r) => !r.success)
        .map((r) => r.error)
        .filter(Boolean)
        .join("; "),
      adapterResults: result.adapterResults,
      // `SubmitResult` carries no response, and the engine builds it with
      // values this component does not hold (sessionToken, completionTimeMs,
      // merged metadata). Omitted rather than reconstructed inaccurately.
      // `CORE-16` threads the real one through.
    };

    const handled = onSubmitError?.(detail);
    if (handled === false) return;
    if (detail.kind === "delivery") setShowSubmitError(true);
  }, [engine, onValidationError, onSubmitError]);

  /**
   * One rule for all three display modes: a form submit event means "the user
   * is done with what is in front of them". The engine decides whether that
   * means advance or finish.
   *
   * Classic is the degenerate case — there is nothing to advance to, so it is
   * always at the end and submit always submits.
   *
   * No validation lives here. `engine.nextSection()` already validates the
   * current section and refuses to advance when it fails (state-manager.ts:215),
   * and `engine.submit()` already validates everything. The renderer's job is
   * only to ask the right one.
   */
  const atEnd =
    displayMode === "classic"
      ? true
      : displayMode === "stepped"
        ? state.currentSectionIndex === state.totalVisibleSections - 1
        : !state.canGoNextQuestion;

  /**
   * Move the form on by one step. Classic has nothing to advance to, so this
   * is a no-op there and `atEnd` is always true.
   *
   * Extracted so the form's submit handler and `FormActionsProvider` share one
   * definition — a screen component's Start button and pressing Enter must do
   * the same thing.
   */
  const advance = useCallback(() => {
    if (displayMode === "stepped") engine.nextSection();
    else if (displayMode === "conversational") engine.nextQuestion();
  }, [displayMode, engine]);

  const formActions = useMemo(() => ({ advance, atEnd }), [advance, atEnd]);

  const handleFormSubmit = useCallback(
    (e: React.FormEvent<HTMLFormElement>) => {
      // Always: the engine owns submission, never the browser.
      e.preventDefault();

      if (review && !reviewing) {
        if (atEnd || returnToReview) {
          openReview();
        } else {
          advance();
        }
        return;
      }
      if (!reviewing && !atEnd) {
        advance();
        return;
      }

      void handleSubmit();
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [atEnd, advance, handleSubmit, review, reviewing, returnToReview],
  );

  /** Opens the review if every answer is valid; otherwise shows the errors on their step. */
  function openReview() {
    const result = engine.validate();
    if (!result.valid) {
      for (const fieldId of Object.keys(result.errors)) engine.touchField(fieldId);
      const target = displayMode === "conversational" ? result.firstErrorFieldId : result.firstErrorSectionId;
      if (target && engine.canGoToStep(target)) engine.goToStep(target);
      return;
    }
    // After an Edit the engine sits on the edited step; move it back to the
    // end of the path, or Submit would send only the answers up to that step.
    const { footprint, footprintIndex } = engine.getState();
    const last = footprint[footprint.length - 1];
    if (last && footprintIndex < footprint.length - 1 && engine.canGoToStep(last)) {
      engine.goToStep(last);
    }
    setReturnToReview(false);
    setReviewing(true);
  }

  const handleResumeDraft = useCallback(async () => {
    await engine.loadDraft();
    setShowDraftPrompt(false);
  }, [engine]);

  const handleDiscardDraft = useCallback(() => {
    engine.clearDraft();
    setShowDraftPrompt(false);
  }, [engine]);

  // Build field labels map for error summary
  const fieldLabels: Record<string, string> = {};
  for (const section of schema.sections) {
    for (const q of section.questions) {
      fieldLabels[q.id] = q.label;
    }
  }

  // Completed state
  if (state.isSubmitted) {
    return (
      <FormEngineThemeProvider theme={theme}>
      <MessagesProvider messages={messages}>
      <SlotsProvider slots={slots}>
      <InterpolationProvider fill={fill}>
        <div className={cn("flex flex-col gap-8", className)}>
          <CompletionScreen action={schema.onComplete} />
        </div>
      </InterpolationProvider>
      </SlotsProvider>
      </MessagesProvider>
      </FormEngineThemeProvider>
    );
  }

  // Draft prompt
  if (showDraftPrompt) {
    return (
      <FormEngineThemeProvider theme={theme}>
      <MessagesProvider messages={messages}>
      <SlotsProvider slots={slots}>
      <InterpolationProvider fill={fill}>
        <div className={cn("flex flex-col gap-8", className)}>
          <DraftResumePrompt
            lastSavedAt={state.lastDraftSavedAt}
            onResume={handleResumeDraft}
            onDiscard={handleDiscardDraft}
          />
        </div>
      </InterpolationProvider>
      </SlotsProvider>
      </MessagesProvider>
      </FormEngineThemeProvider>
    );
  }

  return (
    <FormEngineThemeProvider theme={theme}>
      <MessagesProvider messages={messages}>
      <SlotsProvider slots={slots}>
      <InterpolationProvider fill={fill}>
      <EngineContext.Provider value={engine}>
      <ReferenceDataProvider data={data} locale={schema.settings?.locale} addressLookup={addressLookup}>
      {/* A real <form>, in every display mode. Password managers detect a form
          submit event, Enter works natively, and screen readers get the form
          landmark — none of which a <div> provides.

          noValidate: the engine owns validation. Without it browsers show
          their own bubbles on required / type=email inputs alongside the
          engine's messages, so the respondent sees two error systems. */}
      <form
        ref={formRef}
        className={cn(
          "flex flex-col gap-8",
          stickyNav === true && "fc-form--sticky-nav",
          stickyNav === "phone" && "fc-form--sticky-nav-phone",
          (pinnedHeader || chapters) && "fc-form--pinned-header",
          frame.shell === "focus" && "fc-form--focus",
          frame.shell === "split" && "fc-form--split",
          frame.shell === "stepper" && "fc-form--stepper",
          frame.shell === "dialog" && "fc-form--dialog",
          frame.labels === "side" && "fc-labels--side",
          frame.density === "compact" && "fc-density--compact",
          className,
        )}
        style={
          loading.status === "loading" || frame.loading?.delay
            ? ({ ...frameStyle(frame), "--fc-loading-delay": frame.loading?.delay ?? "150ms" } as React.CSSProperties)
            : frameStyle(frame)
        }
        data-display-mode={displayMode}
        data-loading={loading.status === "loading" ? (loading.reason ?? undefined) : undefined}
        data-loading-animation={loading.status === "loading" ? loadingAnimation : undefined}
        onSubmit={handleFormSubmit}
        noValidate
      >
        <LayoutProvider value={frame}>
          <LoadingProvider value={loading}>
          <FieldRegistryProvider registry={drawRegistry} onUnsupportedField={onUnsupportedField}>
            <FormActionsProvider actions={formActions}>
              <FormErrorBoundary>
                {slots?.Header && (pinnedHeader || (chapters && displayMode !== "classic")) ? (
                  <slots.Header
                    kind={chapters ? "chapters" : "pinned"}
                    title={fill(schema.title)}
                    progress={stepProgress(engine, state)}
                    chapters={chapterNow}
                    navigation={stepNavigation(engine, state)}
                    backLabel={backLabel ?? translate(messages, "nav.back")}
                  />
                ) : (
                  <>
                {pinnedHeader && (
                  <FormHeader title={fill(schema.title)} step={stepProgress(engine, state) ?? undefined} />
                )}
                {chapters && displayMode !== "classic" && Chapter && (
                  <Chapter
                    current={chapterNow.current}
                    total={chapterNow.total}
                    title={chapterNow.title}
                    canGoBack={stepNavigation(engine, state).canGoBack}
                    onBack={stepNavigation(engine, state).back}
                    backLabel={backLabel}
                  />
                )}
                  </>
                )}
                <SplitShell panel={splitPanel}>
                <StepperShell panel={stepperPanel}>
                {waiting && slots?.Loading && (
                  <slots.Loading
                    status={waiting.status}
                    reason={loadingReason ?? "content"}
                    retry={waiting.retry}
                    fields={stepFields(engine, state, displayMode)}
                    displayMode={displayMode as LoadingSlotProps["displayMode"]}
                  />
                )}
                {waiting?.status === "error" && !slots?.Loading && (
                  <StepPlaceholder status="error" onRetry={waiting.retry} />
                )}
                {skeleton && (
                  <span role="status" aria-busy="true" className="sr-only">
                    {translate(messages, "status.loading")}
                  </span>
                )}

                {reviewing && Review ? (
                  <Review
                    sections={reviewSections(engine, state)}
                    onEdit={(section) => {
                      section.edit();
                      setReviewing(false);
                      setReturnToReview(displayMode !== "classic");
                    }}
                    onBack={() => setReviewing(false)}
                    isSubmitting={state.isSubmitting}
                    submitLabel={finalSubmitLabel}
                    prevLabel={backLabel}
                    navClassName={navClass(stickyNav)}
                    hideNavigation={noNavigation}
                  />
                ) : (
                  <>
                {framed && (ready || skeleton) && displayMode === "classic" && (
                  <ClassicModeContent
                    engine={engine}
                    state={state}
                    registry={drawRegistry}
                    fieldLabels={fieldLabels}
                    autoFocus={autoFocus}
                    submitLabel={reviewLabel ?? finalSubmitLabel}
                    hideNavigation={noNavigation}
                    stickyNav={stickyNav}
                    placement={frame.placement}
                    shell={frame.shell}
                    sections={frame.sections}
                    submitError={showSubmitError}
                    submitErrorLabel={submitErrorLabel}
                  />
                )}

                {framed && (ready || skeleton) && displayMode === "stepped" && (
                  <SteppedModeContent
                    engine={engine}
                    state={state}
                    registry={drawRegistry}
                    fieldLabels={fieldLabels}
                    autoFocus={autoFocus}
                    prevLabel={backLabel}
                    nextLabel={(returnToReview && reviewLabel) || (nextLabel ?? schema.settings?.navigation?.nextLabel)}
                    submitLabel={reviewLabel ?? finalSubmitLabel}
                    onSubmit={handleSubmit}
                    progress={bodyProgress}
                    placement={frame.placement}
                    shell={frame.shell}
                    sections={frame.sections}
                    showBack={schema.settings?.navigation?.showBack}
                    hidePrev={chapters}
                    hideNavigation={noNavigation}
                    stickyNav={stickyNav}
                    submitError={showSubmitError}
                    submitErrorLabel={submitErrorLabel}
                  />
                )}

                {framed && (ready || skeleton) && displayMode === "conversational" && (
                  <ConversationalModeContent
                    engine={engine}
                    registry={drawRegistry}
                    autoFocus={autoFocus}
                    autoAdvance={autoAdvance}
                    prevLabel={prevLabel}
                    nextLabel={(returnToReview && reviewLabel) || nextLabel}
                    submitLabel={reviewLabel ?? finalSubmitLabel}
                    onSubmit={handleSubmit}
                    progress={bodyProgress}
                    hidePrev={chapters}
                    hideNavigation={noNavigation}
                    stickyNav={stickyNav}
                    submitError={showSubmitError}
                    submitErrorLabel={submitErrorLabel}
                  />
                )}
                  </>
                )}
                </StepperShell>
                </SplitShell>
              </FormErrorBoundary>
            </FormActionsProvider>
          </FieldRegistryProvider>
          </LoadingProvider>
        </LayoutProvider>
      </form>
    </ReferenceDataProvider>
    </EngineContext.Provider>
    </InterpolationProvider>
      </SlotsProvider>
      </MessagesProvider>
      </FormEngineThemeProvider>
  );
}

// ── Mode-specific content components ──

function ClassicModeContent({
  engine,
  state,
  registry,
  fieldLabels,
  autoFocus,
  submitLabel: submitLabelProp,
  hideNavigation,
  stickyNav,
  placement,
  shell,
  sections,
  submitError,
  submitErrorLabel,
}: {
  engine: FormEngine;
  state: FormState;
  registry: FieldRegistry;
  fieldLabels: Record<string, string>;
  autoFocus?: boolean;
  submitLabel?: string;
  hideNavigation?: boolean;
  stickyNav?: StickyNav;
  placement: Placement;
  shell: Layout["shell"];
  sections: Layout["sections"];
  submitError?: boolean;
  submitErrorLabel?: string;
}) {
  const theme = useTheme();
  const t = useText();
  const { Navigation } = useSlots();
  const submitLabel = submitLabelProp ?? t("nav.submit");
  const loading = useFormLoading();
  return (
    <>
      {state.submitAttempted && !state.isSubmitted && (
        <ErrorSummary errors={state.errors} fieldLabels={fieldLabels} />
      )}
      {submitError && <SubmitErrorNotice message={submitErrorLabel} />}
      <StepFrame engine={engine}>
        <ClassicModeRenderer
          engine={engine}
          theme={theme}
          registry={registry}
          autoFocus={autoFocus}
          placement={placement}
          shell={shell}
          sections={sections}
        />
      </StepFrame>
      {!hideNavigation && Navigation && (
        <Navigation
          navigation={stepNavigation(engine, state)}
          labels={{ back: t("nav.back"), next: t("nav.next"), submit: submitLabel, submitting: t("nav.submitting") }}
          showBack={false}
          className={navClass(stickyNav)}
        />
      )}
      {!hideNavigation && !Navigation && (
        <div className={cn("flex justify-end pt-2", navClass(stickyNav))}>
          <button
            type="submit"
            disabled={state.isSubmitting || loading.status !== "ready"}
            className={cn(
              "px-6 py-2 text-sm rounded-md",
              "bg-primary text-primary-foreground",
              "hover:bg-primary/90 transition-colors",
              state.isSubmitting && "opacity-50 cursor-not-allowed",
            )}
          >
            {state.isSubmitting ? t("nav.submitting") : submitLabel}
          </button>
        </div>
      )}
    </>
  );
}

function SteppedModeContent({
  engine,
  state,
  registry,
  fieldLabels,
  autoFocus,
  prevLabel,
  nextLabel,
  submitLabel,
  onSubmit,
  progress,
  placement,
  shell,
  sections,
  showBack = true,
  hidePrev,
  hideNavigation,
  stickyNav,
  submitError,
  submitErrorLabel,
}: {
  engine: FormEngine;
  state: FormState;
  registry: FieldRegistry;
  fieldLabels: Record<string, string>;
  autoFocus?: boolean;
  prevLabel?: string;
  nextLabel?: string;
  submitLabel?: string;
  onSubmit: () => void;
  progress: Layout["progress"];
  placement: Placement;
  shell: Layout["shell"];
  sections: Layout["sections"];
  showBack?: boolean;
  hidePrev?: boolean;
  hideNavigation?: boolean;
  stickyNav?: StickyNav;
  submitError?: boolean;
  submitErrorLabel?: string;
}) {
  const theme = useTheme();
  const t = useText();
  const { Navigation } = useSlots();
  const visibleSections = engine.getVisibleSections();
  const currentSection = visibleSections.find((s) => s.id === state.currentSectionId);
  const isLastSection = state.currentSectionIndex === state.totalVisibleSections - 1;
  const progressBar = (
    <ProgressBar
      percent={state.progressPercent}
      currentStep={state.stepNumber}
      totalSteps={state.stepCount}
    />
  );

  return (
    <div className="fc-mode-stepped flex flex-col gap-6">
      {progress === "top" && progressBar}

      {state.submitAttempted && !state.isSubmitted && (
        <ErrorSummary errors={state.errors} fieldLabels={fieldLabels} />
      )}
      {submitError && <SubmitErrorNotice message={submitErrorLabel} />}

      <StepFrame engine={engine}>
        {currentSection && (
          <SectionRenderer
            section={currentSection}
            engine={engine}
            theme={theme}
            registry={registry}
            autoFocus={autoFocus}
            placement={placement}
            shell={shell}
            sections={sections}
          />
        )}
      </StepFrame>

      {!hideNavigation && Navigation && (
        <Navigation
          navigation={stepNavigation(engine, state)}
          labels={{
            back: prevLabel ?? t("nav.back"),
            next: nextLabel ?? t("nav.next"),
            submit: submitLabel ?? t("nav.submit"),
            submitting: t("nav.submitting"),
          }}
          showBack={showBack && !hidePrev}
          className={navClass(stickyNav)}
        />
      )}
      {!hideNavigation && !Navigation && (
        <NavigationButtons
          className={navClass(stickyNav)}
          canGoPrev={showBack ? state.canGoPrev : false}
          canGoNext={state.canGoNext}
          isLastSection={isLastSection}
          isSubmitting={state.isSubmitting}
          insideForm
          onPrev={() => engine.prevSection()}
          hidePrev={hidePrev}
          onNext={() => engine.nextSection()}
          onSubmit={onSubmit}
          prevLabel={prevLabel}
          nextLabel={nextLabel}
          submitLabel={submitLabel}
        />
      )}
      {progress === "bottom" && progressBar}
    </div>
  );
}

function ConversationalModeContent({
  engine,
  registry,
  autoFocus,
  autoAdvance,
  prevLabel,
  nextLabel,
  submitLabel,
  onSubmit,
  progress,
  hidePrev,
  hideNavigation,
  stickyNav,
  submitError,
  submitErrorLabel,
}: {
  engine: FormEngine;
  registry: FieldRegistry;
  autoFocus?: boolean;
  autoAdvance?: AutoAdvance;
  prevLabel?: string;
  nextLabel?: string;
  submitLabel?: string;
  onSubmit: () => void;
  progress: Layout["progress"];
  hidePrev?: boolean;
  hideNavigation?: boolean;
  stickyNav?: StickyNav;
  submitError?: boolean;
  submitErrorLabel?: string;
}) {
  const theme = useTheme();
  const ConversationalRenderer = getPart("conversational");
  if (!ConversationalRenderer) return null;
  return (
    <>
      {submitError && <SubmitErrorNotice message={submitErrorLabel} />}
      <ConversationalRenderer
        insideForm
        engine={engine}
        theme={theme}
        registry={registry}
        autoFocus={autoFocus}
        autoAdvance={autoAdvance}
        prevLabel={prevLabel}
        nextLabel={nextLabel}
        submitLabel={submitLabel}
        onSubmit={onSubmit}
        progress={progress}
        hidePrev={hidePrev}
        hideNavigation={hideNavigation}
        stickyNavigation={stickyNav}
      />
    </>
  );
}

/** Stands in for a frame this form does not use (or that has not loaded). */
function PassFrame({ children }: { panel: unknown; children: ReactNode }) {
  return <>{children}</>;
}

/** Every field type in the schema drawn as its skeleton. */
function skeletonRegistry(schema: FormEngineSchema): FieldRegistry {
  const types = new Set(schema.sections.flatMap((section) => section.questions.map((q) => q.type)));
  return Object.fromEntries([...types].map((type) => [type, SkeletonField])) as FieldRegistry;
}

/** The fields of the step on screen, for a `Loading` slot. */
function stepFields(engine: FormEngine, state: FormState, displayMode: string): LoadingSlotProps["fields"] {
  const questions =
    displayMode === "conversational"
      ? [engine.getQuestionById(state.currentQuestionId)].filter((q) => q !== undefined)
      : displayMode === "stepped"
        ? engine.getVisibleFields(state.currentSectionId)
        : engine.getSchema().sections.flatMap((section) => section.questions);
  return questions.map((q) => ({ id: q.id, type: q.type, width: q.layout?.width }));
}

/** A CSS time ("150ms", "0.3s") in ms; `fallback` when absent or unreadable. */
function cssTimeMs(time: string | undefined, fallback: number): number {
  const match = /^\s*([\d.]+)\s*(ms|s)\s*$/.exec(time ?? "");
  if (!match) return fallback;
  return Number(match[1]) * (match[2] === "s" ? 1000 : 1);
}
