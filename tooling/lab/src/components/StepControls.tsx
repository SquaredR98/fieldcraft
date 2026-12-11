import type { Step, StepResult } from "@squaredr/fieldcraft-scenarios";
import { Breakable } from "./Breakable";

export type StepActions = {
  step: () => void;
  play: () => void;
  reset: () => void;
  goTo: (applied: number) => void;
};

type Props = {
  steps: Step[];
  results: StepResult[];
  actions: StepActions;
};

function describe(step: Step): string {
  switch (step.do) {
    case "setValue":
      return `setValue ${step.field} = ${JSON.stringify(step.value)}`;
    case "jumpTo":
      return `jumpTo ${step.section}`;
    default:
      return step.do;
  }
}

const show = (value: unknown) => (value === undefined ? "undefined" : JSON.stringify(value));

function statusOf(result: StepResult | undefined): "passed" | "failed" | "pending" {
  if (!result) {
    return "pending";
  }
  return result.passed ? "passed" : "failed";
}

function StepBar({
  applied,
  total,
  actions,
}: {
  applied: number;
  total: number;
  actions: StepActions;
}) {
  const atEnd = applied >= total;
  return (
    <div className="fc-lab-steps__bar">
      <button
        type="button"
        className="fc-lab-btn fc-lab-btn--primary"
        onClick={actions.step}
        disabled={atEnd}
      >
        Step
      </button>
      <button type="button" className="fc-lab-btn" onClick={actions.play} disabled={atEnd}>
        Play
      </button>
      <button type="button" className="fc-lab-btn" onClick={actions.reset}>
        Reset
      </button>
      <span className="fc-lab-steps__count">
        {applied} / {total}
      </span>
    </div>
  );
}

export function StepControls({ steps, results, actions }: Props) {
  return (
    <section className="fc-lab-steps" aria-label="Steps">
      <h2 className="fc-lab-panel__title">Steps</h2>
      <StepBar applied={results.length} total={steps.length} actions={actions} />

      <ol className="fc-lab-steps__list">
        {steps.map((step, i) => {
          const result = results[i];
          const status = statusOf(result);
          return (
            <li key={i} className="fc-lab-step" data-status={status}>
              <button
                type="button"
                className="fc-lab-step__go"
                aria-label={`Go to step ${i + 1}`}
                onClick={() => actions.goTo(i + 1)}
              >
                <span className="fc-lab-step__index">{i + 1}</span>
                <code>{describe(step)}</code>
              </button>
              {step.note && <p className="fc-lab-step__note">{step.note}</p>}
              {result?.error && <p className="fc-lab-step__error">{result.error}</p>}
              {result && result.checks.length > 0 && (
                <table className="fc-lab-checks">
                  <tbody>
                    {result.checks.map((c) => (
                      <tr key={c.label} data-passed={c.passed}>
                        <th scope="row">{c.label}</th>
                        <td>
                          <Breakable text={show(c.expected)} />
                        </td>
                        <td>
                          <Breakable text={show(c.actual)} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
