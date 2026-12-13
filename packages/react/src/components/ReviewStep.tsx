import { useSlots, type ReviewSlotProps } from "../slots/SlotsContext";
import { useText } from "../messages/MessagesContext";
import { useInterpolate } from "../interpolation/InterpolationContext";
import { NavigationButtons } from "./NavigationButtons";
import type { ReviewSection } from "../utils/steps";

/** Every answer, grouped by section, each section with Edit. */
function ReviewSummary({ sections, onEdit }: ReviewSlotProps) {
  const t = useText();
  const fill = useInterpolate();
  return (
    <div className="fc-review__sections">
      {sections.map((section) => (
        <div key={section.id} className="fc-review__section" data-section-id={section.id}>
          <div className="fc-review__head">
            <h3 className="fc-review__section-title">{section.title ? fill(section.title) : ""}</h3>
            {section.canEdit && (
              <button
                type="button"
                className="fc-review__edit"
                aria-label={t("review.editSection", { section: section.title ? fill(section.title) : "" })}
                onClick={() => onEdit(section)}
              >
                {t("review.edit")}
              </button>
            )}
          </div>
          <dl className="fc-review__answers">
            {section.answers.map((answer) => (
              <div key={answer.id} className="fc-review__row">
                <dt className="fc-review__label">{fill(answer.label)}</dt>
                <dd className="fc-review__value" data-empty={answer.value === "" ? "" : undefined}>
                  {answer.value === "" ? t("review.empty") : answer.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      ))}
    </div>
  );
}

type Props = {
  sections: ReviewSection[];
  onEdit: (section: ReviewSection) => void;
  onBack: () => void;
  isSubmitting: boolean;
  submitLabel?: string;
  prevLabel?: string;
  navClassName?: string;
  hideNavigation?: boolean;
};

/** The review before Submit; a `Review` slot replaces the summary, the buttons stay. */
export function ReviewStep({ sections, onEdit, onBack, isSubmitting, submitLabel, prevLabel, navClassName, hideNavigation }: Props) {
  const t = useText();
  const { Review } = useSlots();
  const Summary = Review ?? ReviewSummary;
  return (
    <div className="fc-review" data-slot="review">
      <h2 className="fc-review__title">{t("review.title")}</h2>
      <Summary sections={sections} onEdit={onEdit} />
      {!hideNavigation && (
        <NavigationButtons
          className={navClassName}
          canGoPrev
          canGoNext={false}
          isLastSection
          isSubmitting={isSubmitting}
          insideForm
          onPrev={onBack}
          onNext={() => {}}
          onSubmit={() => {}}
          prevLabel={prevLabel}
          submitLabel={submitLabel}
        />
      )}
    </div>
  );
}
