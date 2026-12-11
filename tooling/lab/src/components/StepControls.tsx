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
    case "goToStep":
      return `goToStep ${step.step}`;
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

export function StepControls({ steps, results, actions }: Props) {
  return (
    <section className="fc-lab-steps" aria-label="Steps">
      <div className="fc-lab-steps__bar">
        <h2 className="fc-lab-panel__title">Steps</h2>
        <span className="fc-lab-steps__count">
          {results.length} / {steps.length}
        </span>
      </div>

      <ol className="fc-lab-steps__list">
        {steps.map((step, i) => {
          const result = results[i];
          const status = statusOf(result);
          return (
            <li key={i} className="fc-lab-step" data-status={status}>
              <button
                type="button"
                className="fc-lab-step__go"
                aria-label={`Replay to step ${i + 1}`}
                onClick={() => actions.goTo(i + 1)}
              >
                <span className="fc-lab-step__index">{i + 1}</span>
                <code>{describe(step)}</code>
              </button>
              {step.note && <p className="fc-lab-step__note">{step.note}</p>}
              {result?.error && <p className="fc-lab-step__error">{result.error}</p>}
              {result && result.checks.length > 0 && (
                <table className="fc-lab-checks">
                  <thead>
                    <tr>
                      <th scope="col">Check</th>
                      <th scope="col">Expected</th>
                      <th scope="col">Actual</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.checks.map((c) => (
                      <tr key={c.label} data-passed={c.passed}>
                        <th scope="row">
                          <Breakable text={c.label} at="." />
                        </th>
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
