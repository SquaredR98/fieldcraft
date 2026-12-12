import { useMessages } from "../messages/MessagesContext";

export type ChapterHeaderProps = {
  /** One-based position of the current section among the visible ones. */
  current: number;
  total: number;
  /** The current section's title. */
  title?: string;
  canGoBack: boolean;
  onBack: () => void;
  backLabel?: string;
};

export function ChapterHeader({
  current,
  total,
  title,
  canGoBack,
  onBack,
  backLabel: backLabelProp,
}: ChapterHeaderProps) {
  const t = useMessages();
  const backLabel = backLabelProp ?? t("nav.back");

  const part = t("progress.partOf", { current, total });
  return (
    <div className="fc-form-header fc-form-header--chapters" data-slot="form-header">
      <div className="fc-form-header__inner">
        <div className="fc-form-header__row">
          <button
            type="button"
            className="fc-chapters__back"
            onClick={onBack}
            disabled={!canGoBack}
            aria-label={backLabel}
          >
            <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
              <path
                d="M10 3 5 8l5 5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
          <span className="fc-chapters__label">
            {part}
            {title && <span className="fc-chapters__title"> · {title}</span>}
          </span>
        </div>
        <div
          className="fc-chapters"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={current}
          aria-valuetext={part}
          aria-label={t("progress.label")}
        >
          {Array.from({ length: total }, (_, i) => (
            <span
              key={i}
              data-slot="chapter-segment"
              data-state={i + 1 < current ? "done" : i + 1 === current ? "current" : "upcoming"}
              className="fc-chapters__segment"
            />
          ))}
        </div>
      </div>
    </div>
  );
}
