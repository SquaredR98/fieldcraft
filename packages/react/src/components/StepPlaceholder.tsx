import { Button } from "./ui/button";
import { useMessages } from "../messages/MessagesContext";

type Props = {
  status: "loading" | "error";
  onRetry: () => void;
  loadingLabel?: string;
  errorLabel?: string;
  retryLabel?: string;
};

/**
 * Stands in for a step whose text has not arrived (lean engine). It keeps the
 * step's place at a fixed minimum height, so nothing jumps when the text lands.
 * A failure is visible and retryable, never a blank step.
 */
export function StepPlaceholder({
  status,
  onRetry,
  loadingLabel: loadingLabelProp,
  errorLabel: errorLabelProp,
  retryLabel: retryLabelProp,
}: Props) {
  const t = useMessages();
  const loadingLabel = loadingLabelProp ?? t("status.loading");
  const errorLabel = errorLabelProp ?? t("status.loadError");
  const retryLabel = retryLabelProp ?? t("status.retry");

  if (status === "error") {
    return (
      <div role="alert" className="fc-step-placeholder" data-slot="step-placeholder" data-status="error">
        <p className="fc-step-placeholder__message">{errorLabel}</p>
        <Button type="button" variant="outline" onClick={onRetry}>
          {retryLabel}
        </Button>
      </div>
    );
  }
  return (
    <div
      role="status"
      aria-busy="true"
      className="fc-step-placeholder"
      data-slot="step-placeholder"
      data-status="loading"
    >
      <span className="sr-only">{loadingLabel}</span>
      <span className="fc-step-placeholder__line" aria-hidden="true" />
      <span className="fc-step-placeholder__line fc-step-placeholder__line--short" aria-hidden="true" />
      <span className="fc-step-placeholder__field" aria-hidden="true" />
    </div>
  );
}
