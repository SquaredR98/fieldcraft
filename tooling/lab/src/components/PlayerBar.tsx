import { useId } from "react";
import type { Step, StepResult } from "@squaredr/fieldcraft-scenarios";
import type { FormEngineSchema } from "@squaredr/fieldcraft";
import { NETWORKS, type Network } from "../loading";
import { describeAction } from "../story";
import type { EngineMode } from "../usePlayer";
import type { StepActions } from "./StepControls";

type Props = {
  steps: Step[];
  results: StepResult[];
  schema: FormEngineSchema;
  actions: StepActions;
  playing: boolean;
  onTogglePlay: () => void;
  mode: EngineMode;
  onMode: (mode: EngineMode) => void;
};

const MODES: [EngineMode, string][] = [
  ["full", "Full schema"],
  ...(Object.keys(NETWORKS) as Network[]).map((n): [EngineMode, string] => [
    n,
    `Lean · ${NETWORKS[n].label}`,
  ]),
];

function statusOf(result: StepResult | undefined): "passed" | "failed" | "pending" {
  if (!result) {
    return "pending";
  }
  return result.passed ? "passed" : "failed";
}

/** One dot per step: done (✓/✗) or still to come. Click to go there. */
function Timeline({
  steps,
  results,
  schema,
  actions,
}: Omit<Props, "playing" | "onTogglePlay" | "mode" | "onMode">) {
  const applied = results.length;
  return (
    <ol className="fc-lab-timeline" aria-label="Step timeline">
      {steps.map((step, i) => (
        <li key={i}>
          <button
            type="button"
            className="fc-lab-timeline__dot"
            data-status={statusOf(results[i])}
            aria-current={i === applied - 1 ? "step" : undefined}
            aria-label={`Go to step ${i + 1}`}
            title={`${i + 1}. ${describeAction(step, schema)}`}
            onClick={() => actions.goTo(i + 1)}
          >
            {i + 1}
          </button>
        </li>
      ))}
    </ol>
  );
}

function EnginePicker({ mode, onMode }: Pick<Props, "mode" | "onMode">) {
  const id = useId();
  return (
    // A sibling label, not a wrapping one: wrapped, the options' text leaks into the name.
    <div className="fc-lab-engine">
      <label htmlFor={id}>Engine</label>
      <select id={id} value={mode} onChange={(e) => onMode(e.target.value as EngineMode)}>
        {MODES.map(([key, label]) => (
          <option key={key} value={key}>
            {label}
          </option>
        ))}
      </select>
    </div>
  );
}

/** Where the scenario is, and the controls to move through it. */
export function PlayerBar(props: Props) {
  const { steps, results, actions, playing, onTogglePlay } = props;
  const applied = results.length;
  const atEnd = applied >= steps.length;

  return (
    <div className="fc-lab-player" role="group" aria-label="Player">
      <span className="fc-lab-player__count">
        {applied === 0 ? "Start" : `Step ${applied} of ${steps.length}`}
      </span>
      <Timeline {...props} />
      <div className="fc-lab-player__controls">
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
      <EnginePicker mode={props.mode} onMode={props.onMode} />
    </div>
  );
}
