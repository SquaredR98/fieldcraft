import { Button } from "./ui/button";
import { cn } from "../utils/cn";
import { useText } from "../messages/MessagesContext";
import { useFormLoading } from "../loading/LoadingContext";

export type NavigationButtonsProps = {
  canGoPrev: boolean;
  canGoNext: boolean;
  isLastSection: boolean;
  isSubmitting: boolean;
  onPrev: () => void;
  onNext: () => void;
  onSubmit: () => void;
  className?: string;
  prevLabel?: string;
  nextLabel?: string;
  submitLabel?: string;
  /**
   * Set when rendered inside a `<form>` whose submit handler already advances
   * or submits — as `FormEngineRenderer` does in every display mode.
   *
   * The forward button is then `type="submit"` with **no** click handler, so
   * Enter and a click take one path. This matters because `nextSection()` is
   * not idempotent: running `onNext` on click *and* letting the submit event
   * fire would advance twice and skip a step.
   *
   * Left unset (the default) the buttons are plain `type="button"` controls
   * driven by `onNext` / `onSubmit`, which is what a consumer rendering this
   * component standalone needs.
   *
   * @since 1.12.0
   */
  insideForm?: boolean;
  /** No Back here: the form shows it elsewhere (the focus layout's header). @since 2.0.0 */
  hidePrev?: boolean;
};

export function NavigationButtons({
  canGoPrev,
  canGoNext,
  isLastSection,
  isSubmitting,
  onPrev,
  onNext,
  onSubmit,
  className,
  prevLabel: prevLabelProp,
  nextLabel: nextLabelProp,
  submitLabel: submitLabelProp,
  insideForm = false,
  hidePrev = false,
}: NavigationButtonsProps) {
  const t = useText();
  // Held while the step loads; they keep their place so nothing shifts.
  const busy = useFormLoading().status !== "ready";
  const prevLabel = prevLabelProp ?? t("nav.back");
  const nextLabel = nextLabelProp ?? t("nav.next");
  const submitLabel = submitLabelProp ?? t("nav.submit");

  return (
    <div
      className={cn(
        hidePrev ? "flex justify-end gap-3 pt-2" : "flex justify-between gap-3 pt-2",
        className,
      )}
    >
      {!hidePrev && (
        <Button
          type="button"
          variant="outline"
          onClick={onPrev}
          disabled={!canGoPrev || busy}
          aria-label={prevLabel}
        >
          {prevLabel}
        </Button>
      )}

      {/* Inside a form the forward button submits and carries no click
          handler \u2014 the form's onSubmit does the work, so Enter and a click
          are one path. Outside a form it is an ordinary button driven by the
          callback. Never both: `nextSection()` advances on every call, so
          doing both would skip a step. */}
      {isLastSection ? (
        <Button
          type={insideForm ? "submit" : "button"}
          onClick={insideForm ? undefined : onSubmit}
          disabled={isSubmitting || busy}
          aria-label={submitLabel}
        >
          {isSubmitting ? t("nav.submitting") : submitLabel}
        </Button>
      ) : (
        <Button
          type={insideForm ? "submit" : "button"}
          onClick={insideForm ? undefined : onNext}
          disabled={!canGoNext || busy}
          aria-label={nextLabel}
        >
          {nextLabel}
        </Button>
      )}
    </div>
  );
}
