import { useId, useState, type ReactNode } from "react";
import { useSlots, type StepperSlotProps } from "../slots/SlotsContext";
import { useText } from "../messages/MessagesContext";
import { useFormLoading } from "../loading/LoadingContext";
import type { StepItem } from "../utils/steps";
import { useDomId } from "../hooks/useDomId";

const STATUS_KEY = {
  done: "stepper.status.done",
  current: "stepper.status.current",
  upcoming: "stepper.status.upcoming",
  skipped: "stepper.status.skipped",
} as const;

function Marker({ step, index }: { step: StepItem; index: number }) {
  return (
    <span className="fc-stepper__marker" aria-hidden="true">
      {step.status === "done" ? (
        <svg viewBox="0 0 16 16" width="12" height="12">
          <path
            d="m3.5 8.5 3 3 6-7"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      ) : (
        index + 1
      )}
    </span>
  );
}

/** The `stepper` rail: each step with its status; on a phone, a strip that opens the list. */
function StepperRail({ steps, current, total, displayMode, reviewing }: StepperSlotProps) {
  const domId = useDomId();
  const t = useText();
  const loading = useFormLoading().status === "loading";
  const [open, setOpen] = useState(false);
  const listId = useId();
  const classic = displayMode === "classic";
  const here = steps.find((s) => s.status === "current");
  return (
    <nav
      className="fc-stepper__rail"
      data-slot="stepper"
      data-open={open ? "" : undefined}
      aria-label={t("stepper.label")}
    >
      <button
        type="button"
        className="fc-stepper__strip"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((o) => !o)}
      >
        <span className="fc-stepper__strip-text">
          {reviewing
            ? t("review.title")
            : classic
              ? t("stepper.label")
              : `${t("progress.stepOf", { current, total })} · ${here?.title ?? ""}`}
        </span>
        <svg className="fc-stepper__chevron" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
          <path
            d="m4 6 4 4 4-4"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
      <div id={listId} className="fc-stepper__panel">
        <ol className="fc-stepper__list">
          {steps.map((step, index) => {
            const title =
              !step.title && (loading || step.pending) ? (
                <span className="fc-skeleton fc-skeleton--line-short" aria-hidden="true" />
              ) : (
                <span className="fc-stepper__title">{step.title}</span>
              );
            const body: ReactNode = (
              <>
                <Marker step={step} index={index} />
                <span className="fc-stepper__text">
                  {title}
                  {step.status === "skipped" && <span className="fc-stepper__note">{t("stepper.skipped")}</span>}
                  {!classic && <span className="sr-only">{`, ${t(STATUS_KEY[step.status])}`}</span>}
                </span>
              </>
            );
            return (
              <li
                key={step.id}
                className="fc-stepper__step"
                data-slot="stepper-step"
                data-step-id={step.id}
                data-state={classic ? undefined : step.status}
                aria-current={!classic && step.status === "current" ? "step" : undefined}
              >
                {classic ? (
                  <a className="fc-stepper__item" href={`#${domId(`fc-section-title-${step.id}`)}`}>
                    {body}
                  </a>
                ) : step.canGo ? (
                  <button
                    type="button"
                    className="fc-stepper__item"
                    onClick={() => {
                      step.go();
                      setOpen(false);
                    }}
                  >
                    {body}
                  </button>
                ) : (
                  <div className="fc-stepper__item">{body}</div>
                )}
              </li>
            );
          })}
        </ol>
      </div>
    </nav>
  );
}

/** Lays the form out as the step rail and the step when the layout is `stepper`; otherwise its children. */
export function StepperFrame({ panel, children }: { panel: StepperSlotProps | null; children: ReactNode }) {
  const { Stepper } = useSlots();
  if (!panel) {
    return <>{children}</>;
  }
  const Rail = Stepper ?? StepperRail;
  return (
    <div className="fc-stepper">
      <Rail {...panel} />
      <div className="fc-stepper__main">{children}</div>
    </div>
  );
}
