import type { Scenario, StepResult } from "@squaredr/fieldcraft-scenarios";
import { describeAction } from "../../story";

type Props = {
  scenario: Scenario;
  results: StepResult[];
};

/** Did the step do what the scenario expects? In words. */
function verdict(result: StepResult): { ok: boolean; text: string } {
  if (result.error) {
    return { ok: false, text: `Error: ${result.error}` };
  }
  const failed = result.checks.filter((c) => !c.passed);
  if (failed.length > 0) {
    const list = failed.map((c) => c.label.replace(/^state\./, "")).join(", ");
    return { ok: false, text: `Not as expected: ${list}` };
  }
  // A refusal the scenario expects is the point of the step, so say it.
  const refused = result.returned === false ? "Refused, as expected" : "As expected";
  if (result.checks.length === 0) {
    return { ok: true, text: result.returned === false ? "Refused" : "Done" };
  }
  const n = result.checks.length;
  return { ok: true, text: `${refused} (${n} ${n === 1 ? "check" : "checks"})` };
}

function startHint(scenario: Scenario): string {
  const first = scenario.steps[0];
  return first
    ? `Press Next step to begin: ${describeAction(first, scenario.schema)}`
    : "This scenario has no steps.";
}

/** What just happened, in words: the verdict, the action, and the scenario's note. */
export function Narration({ scenario, results }: Props) {
  const last = results[results.length - 1];
  const check = last ? verdict(last) : null;

  return (
    <section className="fc-lab-story" aria-label="What is happening">
      <p className="fc-lab-story__line">
        {check && (
          <span className="fc-lab-story__verdict" data-ok={check.ok}>
            {check.ok ? "✓" : "✗"} {check.text}
          </span>
        )}
        <span className="fc-lab-story__action">
          {last ? describeAction(last.step, scenario.schema) : startHint(scenario)}
        </span>
      </p>
      {last?.step.note && <p className="fc-lab-story__note">{last.step.note}</p>}
    </section>
  );
}
