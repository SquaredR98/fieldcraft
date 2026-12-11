import type { FormEngine } from "@squaredr/fieldcraft-core";
import type { Scenario, StepResult } from "@squaredr/fieldcraft-scenarios";
import { describeAction, whereNow } from "../../story";
import { useEngineState } from "../../useEngineState";
import type { StepActions } from "../StepControls";

type Props = {
  scenario: Scenario;
  results: StepResult[];
  actions: StepActions;
  engine: FormEngine | null;
  playing: boolean;
  onTogglePlay: () => void;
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

function Now({ engine, scenario }: { engine: FormEngine; scenario: Scenario }) {
  const state = useEngineState(engine);
  return (
    <p className="fc-lab-story__now">
      Now on <strong>{whereNow(scenario.schema, state)}</strong>
    </p>
  );
}

function Controls({ props, applied, total }: { props: Props; applied: number; total: number }) {
  const { actions, playing, onTogglePlay } = props;
  const atEnd = applied >= total;
  return (
    <div className="fc-lab-story__controls">
      <button type="button" className="fc-lab-btn" onClick={actions.reset}>
        Reset
      </button>
      <button
        type="button"
        className="fc-lab-btn"
        onClick={() => actions.goTo(applied - 1)}
        disabled={applied === 0}
      >
        <span aria-hidden="true">←</span>
        {" Previous step"}
      </button>
      <button
        type="button"
        className="fc-lab-btn fc-lab-btn--primary"
        onClick={actions.step}
        disabled={atEnd}
      >
        {"Next step "}
        <span aria-hidden="true">→</span>
      </button>
      <button type="button" className="fc-lab-btn" onClick={onTogglePlay} disabled={atEnd}>
        {playing ? "Pause" : "Play all"}
      </button>
    </div>
  );
}

/** What just happened, in words, and what comes next. */
export function Narration(props: Props) {
  const { scenario, results, engine } = props;
  const total = scenario.steps.length;
  const applied = results.length;
  const last = results[applied - 1];
  const upcoming = scenario.steps[applied];
  const schema = scenario.schema;
  const check = last ? verdict(last) : null;

  return (
    <section className="fc-lab-story" aria-label="What is happening">
      <div className="fc-lab-story__head">
        <span className="fc-lab-story__count">
          {applied === 0 ? "Start" : `Step ${applied} of ${total}`}
        </span>
        {check && (
          <span className="fc-lab-story__verdict" data-ok={check.ok}>
            {check.ok ? "✓" : "✗"} {check.text}
          </span>
        )}
      </div>
      <p className="fc-lab-story__action">
        {last ? describeAction(last.step, schema) : "Nothing done yet."}
      </p>
      {last?.step.note && <p className="fc-lab-story__note">{last.step.note}</p>}
      {engine && <Now engine={engine} scenario={scenario} />}
      <div className="fc-lab-story__foot">
        <p className="fc-lab-story__next">
          {upcoming ? (
            <>
              Next: <strong>{describeAction(upcoming, schema)}</strong>
            </>
          ) : (
            "End of the scenario."
          )}
        </p>
        <Controls props={props} applied={applied} total={total} />
      </div>
    </section>
  );
}
