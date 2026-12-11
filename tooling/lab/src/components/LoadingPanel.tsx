import { useId, useMemo, useSyncExternalStore } from "react";
import { NETWORKS, type LoadRun, type Network, type Totals } from "../loading";
import type { EngineMode } from "../usePlayer";
import { ContentMap } from "./loading/ContentMap";
import { RequestLog } from "./loading/RequestLog";

const kb = (bytes: number) => `${(bytes / 1024).toFixed(1)} KB`;

const MODES: [EngineMode, string][] = [
  ["full", "Full schema"],
  ...(Object.keys(NETWORKS) as Network[]).map((n): [EngineMode, string] => [n, NETWORKS[n].label]),
];

function ModePicker({ value, onChange }: { value: EngineMode; onChange: (m: EngineMode) => void }) {
  const name = useId();
  return (
    <div className="fc-lab-seg" role="radiogroup" aria-label="What runs the form">
      {MODES.map(([key, label]) => (
        <label key={key} className="fc-lab-seg__option">
          <input
            type="radio"
            name={name}
            value={key}
            checked={value === key}
            onChange={() => onChange(key)}
            aria-label={label.split(" · ")[0]}
          />
          <span>{label}</span>
        </label>
      ))}
    </div>
  );
}

type SummaryProps = { status: string; totals: Totals; requests: number; onRetry: () => void };

/**
 * Downloaded bytes are not a share of the pack: each response repeats the
 * form-level text, so on a small form per-step loading costs more than the
 * whole pack. Both figures are shown as they are.
 */
function Summary({ status, totals, requests, onRetry }: SummaryProps) {
  const plural = requests === 1 ? "request" : "requests";
  return (
    <div className="fc-lab-load__summary">
      <span className="fc-lab-pill" data-status={status}>
        {status}
      </span>
      <span className="fc-lab-load__figure">
        <strong>{`${totals.loadedIds} of ${totals.totalIds} ids`}</strong>
      </span>
      <span className="fc-lab-load__figure">
        {kb(totals.loadedBytes)} in {requests} {plural} · whole pack {kb(totals.totalBytes)}
      </span>
      {status === "error" && (
        <button type="button" className="fc-lab-btn" onClick={onRetry}>
          Retry
        </button>
      )}
    </div>
  );
}

function useRunVersion(run: LoadRun | null): void {
  const subscribe = useMemo(() => (run ? run.subscribe : () => () => {}), [run]);
  const version = useMemo(() => (run ? run.version : () => -1), [run]);
  useSyncExternalStore(subscribe, version, version);
}

const LEAN_NOTE =
  "The form above runs the lean engine: each step's text is fetched " +
  "over this simulated network as the respondent reaches it.";
const FULL_NOTE =
  "The form above runs the full schema. Pick a network to run it lean, " +
  "loading each step's text as it is reached.";

type Props = {
  /** The run the form is on now: null while it runs the full schema. */
  run: LoadRun | null;
  mode: EngineMode;
  onMode: (mode: EngineMode) => void;
};

/**
 * Chooses what runs the form, and reports what the lean engine fetches and
 * when. The report describes the very engine the form is drawn from.
 */
export function LoadingPanel({ run, mode, onMode }: Props) {
  useRunVersion(run);
  return (
    <section className="fc-lab-load" aria-label="Lean loading">
      <div className="fc-lab-load__header">
        <h2 className="fc-lab-panel__title">Lean loading</h2>
        <ModePicker value={mode} onChange={onMode} />
        <p className="fc-lab-panel__sub fc-lab-load__sub">{run ? LEAN_NOTE : FULL_NOTE}</p>
      </div>
      {run && (
        <>
          <Summary
            status={run.engine.getContentState().status}
            totals={run.totals()}
            requests={run.requests().length}
            onRetry={() => run.engine.retryContent()}
          />
          <ContentMap sections={run.contentMap()} />
          <RequestLog requests={run.requests()} />
        </>
      )}
    </section>
  );
}
