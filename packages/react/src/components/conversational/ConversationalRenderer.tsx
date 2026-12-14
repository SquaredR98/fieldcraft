import { useCallback, useEffect, useRef } from "react";
import { isDisplayType, type FormEngine, type FormEngineTheme, type Question } from "@squaredr/fieldcraft";
import type { FieldRegistry } from "../../registry/field-registry";
import { FieldRenderer } from "../FieldRenderer";
import { cn } from "../../utils/cn";
import { useText } from "../../messages/MessagesContext";
import { useSlots } from "../../slots/SlotsContext";
import { useFormLoading } from "../../loading/LoadingContext";
import { StepFrame } from "../StepFrame";
import { stepCompanions, stepNavigation } from "../../utils/steps";
import { navClass, type StickyNav } from "../../utils/nav-class";
import { resolveAutoAdvance, type AutoAdvance } from "../../utils/auto-advance";


export type ConversationalRendererProps = {
  engine: FormEngine;
  theme: FormEngineTheme;
  registry: FieldRegistry;
  autoFocus?: boolean;
  /** Move on by itself once a choice is made: `true`, `false`, or `{ delay, types }`. */
  autoAdvance?: AutoAdvance;
  prevLabel?: string;
  nextLabel?: string;
  submitLabel?: string;
  onSubmit: () => void;
  /** Where the counter and bar go. Default `top`. */
  progress?: "top" | "bottom" | "none";
  hideNavigation?: boolean;
  /** The buttons in a bar that stays at the bottom of the screen. */
  stickyNavigation?: StickyNav;
  /**
   * Set when rendered inside a `<form>` whose submit handler already advances
   * or submits — as `FormEngineRenderer` does.
   *
   * The forward button is then `type="submit"` with no click handler, so Enter
   * and a click take one path. Without this the button is a plain
   * `type="button"` driven by its own handler, which is what a consumer
   * rendering this component standalone needs.
   *
   * @since 1.12.0
   */
  insideForm?: boolean;
  /** No Back in the footer: the form shows it elsewhere. @since 2.0.0 */
  hidePrev?: boolean;
};

function onScreen(el: HTMLElement): boolean {
  const box = el.getBoundingClientRect();
  return box.bottom > 0 && box.top < window.innerHeight && box.right > 0 && box.left < window.innerWidth;
}

/**
 * Conversational mode: renders ONE question at a time with prev/next
 * navigation and keyboard support (Enter to advance).
 */
export function ConversationalRenderer({
  engine,
  theme,
  registry,
  autoFocus = true,
  autoAdvance = true,
  prevLabel: prevLabelProp,
  nextLabel: nextLabelProp,
  submitLabel: submitLabelProp,
  onSubmit,
  progress = "top",
  hideNavigation,
  stickyNavigation,
  insideForm = false,
  hidePrev = false,
}: ConversationalRendererProps) {
  const t = useText();
  const { Navigation } = useSlots();
  const busy = useFormLoading().status !== "ready";
  const prevLabel = prevLabelProp ?? t("nav.back");
  const nextLabel = nextLabelProp ?? t("nav.next");
  const submitLabel = submitLabelProp ?? t("nav.submit");

  const state = engine.getState();
  const containerRef = useRef<HTMLDivElement>(null);

  const currentQuestion = engine.getQuestionById(state.currentQuestionId);
  const isLastQuestion = !state.canGoNextQuestion;
  const isPresentation = !!currentQuestion && isDisplayType(currentQuestion.type);
  const forwardLabel = isLastQuestion ? submitLabel : isPresentation ? t("nav.continue") : nextLabel;
  const companions = stepCompanions(engine.getVisibleFields(state.currentSectionId), state.currentQuestionId);
  const renderDisplay = (field: Question) => (
    <FieldRenderer
      key={field.id}
      field={field}
      value={undefined}
      touched={false}
      disabled={false}
      readonly={false}
      onChange={() => {}}
      onBlur={() => {}}
      onFocus={() => {}}
      theme={theme}
      registry={registry}
      fieldValues={state.values}
    />
  );
  const [hintBefore, hintAfter = ""] = t("nav.enterHint", { key: "{key}" }).split("{key}");

  const handleNext = useCallback(() => {
    if (isLastQuestion) {
      onSubmit();
    } else {
      engine.nextQuestion();
    }
  }, [engine, isLastQuestion, onSubmit]);

  const handlePrev = useCallback(() => {
    engine.prevQuestion();
  }, [engine]);

  // Auto-advance: after selecting a value on qualifying field types,
  // advance to the next question after a short delay.
  const autoAdvanceTimerRef = useRef<ReturnType<typeof setTimeout>>(null);

  const handleChange = useCallback(
    (fieldId: string, value: unknown) => {
      engine.setValue(fieldId, value);

      const advance = resolveAutoAdvance(autoAdvance);
      if (!advance || !currentQuestion) return;
      if (!advance.types.includes(currentQuestion.type)) return;
      // Only advance if a value was actually selected (not cleared)
      if (value === undefined || value === null || value === "") return;

      if (autoAdvanceTimerRef.current) clearTimeout(autoAdvanceTimerRef.current);
      autoAdvanceTimerRef.current = setTimeout(() => {
        handleNext();
      }, advance.delay);
    },
    [engine, autoAdvance, currentQuestion, handleNext],
  );

  // Clean up timer on unmount or question change
  useEffect(() => {
    return () => {
      if (autoAdvanceTimerRef.current) clearTimeout(autoAdvanceTimerRef.current);
    };
  }, [state.currentQuestionId]);

  // Enter-to-advance is handled natively now: FormEngineRenderer wraps every
  // display mode in a real <form>, and the forward button below is its submit
  // control. The browser already does what the previous hand-rolled keydown
  // listener did — including leaving Enter alone inside a textarea — so that
  // listener was removed rather than left to fight the form for the event.

  // The opening question is focused only when its field is on screen, and without scrolling:
  // a form further down a page otherwise pulled the page to itself on load.
  const openingQuestionId = useRef(state.currentQuestionId);
  useEffect(() => {
    if (!autoFocus || !containerRef.current) return;
    const focusable = containerRef.current.querySelector<HTMLElement>(
      'input:not([type="hidden"]), select, textarea, [tabindex="0"]',
    );
    if (!focusable) return;
    const opening = state.currentQuestionId === openingQuestionId.current;
    if (opening && !onScreen(focusable)) return;
    focusable.focus(opening ? { preventScroll: true } : undefined);
  }, [autoFocus, state.currentQuestionId]);

  if (!currentQuestion) {
    return null;
  }

  const progressBlock = (
    <>
      {/* Question counter */}
      <div className="text-sm text-muted-foreground">
        {t("progress.questionCount", {
          current: state.stepNumber,
          total: state.stepCount,
        })}
      </div>

      {/* Progress bar */}
      <div
        className="h-1 bg-border rounded-full overflow-hidden"
        role="progressbar"
        aria-valuenow={state.questionProgressPercent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={t("progress.questionOf", {
          current: state.stepNumber,
          total: state.stepCount,
        })}
      >
        <div
          className="h-full bg-primary rounded-full transition-[width] duration-300 ease-in-out"
          style={{ width: `${state.questionProgressPercent}%` }}
        />
      </div>
    </>
  );

  return (
    <div ref={containerRef} className="fc-mode-conversational flex flex-col gap-6">
      {progress === "top" && progressBlock}

      <StepFrame engine={engine}>
        {companions.before.map(renderDisplay)}
        <FieldRenderer
          field={currentQuestion}
          value={state.values[currentQuestion.id]}
          error={state.errors[currentQuestion.id]}
          notices={state.notices[currentQuestion.id]}
          touched={!!state.touched[currentQuestion.id]}
          disabled={engine.isFieldDisabled(currentQuestion.id)}
          readonly={engine.isFieldReadonly(currentQuestion.id)}
          onChange={(val) => handleChange(currentQuestion.id, val)}
          onBlur={() => engine.touchField(currentQuestion.id)}
          onFocus={() => engine.focusField(currentQuestion.id)}
          theme={theme}
          registry={registry}
          fieldValues={state.values}
        />
        {companions.after.map(renderDisplay)}
      </StepFrame>

      {/* Navigation */}
      {!hideNavigation && Navigation && (
        <Navigation
          navigation={stepNavigation(engine, state)}
          labels={{
            back: prevLabel,
            next: isPresentation ? t("nav.continue") : nextLabel,
            submit: submitLabel,
            submitting: t("nav.submitting"),
          }}
          showBack={!hidePrev}
          className={navClass(stickyNavigation)}
        />
      )}
      {!hideNavigation && !Navigation && (
        <>
          <div
            className={cn(
              hidePrev ? "flex justify-end gap-3 pt-4" : "flex justify-between gap-3 pt-4",
              navClass(stickyNavigation),
            )}
          >
            {!hidePrev && (
              <button
                type="button"
                onClick={handlePrev}
                disabled={!state.canGoPrevQuestion || busy}
                className={cn(
                  "px-4 py-2 text-sm rounded-md border border-border",
                  "transition-colors",
                  state.canGoPrevQuestion
                    ? "hover:bg-accent text-foreground"
                    : "text-muted-foreground opacity-50 cursor-not-allowed",
                )}
                aria-label={prevLabel}
              >
                {prevLabel}
              </button>
            )}

            <button
              type={insideForm ? "submit" : "button"}
              onClick={insideForm ? undefined : handleNext}
              disabled={state.isSubmitting || busy}
              className={cn(
                "px-6 py-2 text-sm rounded-md",
                "bg-primary text-primary-foreground",
                "hover:bg-primary/90 transition-colors",
                state.isSubmitting && "opacity-50 cursor-not-allowed",
              )}
              aria-label={forwardLabel}
            >
              {state.isSubmitting ? t("nav.submitting") : forwardLabel}
            </button>
          </div>

          {/* Keyboard hint */}
          <p className="text-xs text-muted-foreground text-center">
            {hintBefore}
            <kbd className="px-1.5 py-0.5 bg-muted rounded text-[10px] font-mono">{t("nav.enterKey")}</kbd>
            {hintAfter}
          </p>
        </>
      )}
      {progress === "bottom" && progressBlock}
    </div>
  );
}
