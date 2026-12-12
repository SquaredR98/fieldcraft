import { ProgressBar } from "./ProgressBar";

export type FormHeaderProps = {
  title: string;
  /** Absent in classic mode, which has no steps. */
  step?: { current: number; total: number; percent: number };
};

export function FormHeader({ title, step }: FormHeaderProps) {
  return (
    <div className="fc-form-header" data-slot="form-header">
      <div className="fc-form-header__inner">
        <div className="fc-form-header__row">
          <span className="fc-form-header__title">{title}</span>
          {step && (
            <span className="fc-form-header__step">
              Step {step.current} of {step.total}
            </span>
          )}
        </div>
        {step && (
          <ProgressBar
            percent={step.percent}
            currentStep={step.current}
            totalSteps={step.total}
            showCount={false}
          />
        )}
      </div>
    </div>
  );
}
