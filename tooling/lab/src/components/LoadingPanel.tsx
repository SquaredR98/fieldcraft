import { useMemo, useSyncExternalStore } from "react";
import type { LoadRun, Totals } from "../loading";
import { ContentMap } from "./loading/ContentMap";
import { RequestLog } from "./loading/RequestLog";

const kb = (bytes: number) => `${(bytes / 1024).toFixed(1)} KB`;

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

const FULL_NOTE =
  "The form runs the full schema, so nothing is fetched. Pick a lean engine " +
  "in the player bar to load each step's text over a simulated network.";

type Props = {
  /** The run the form is on now: null while it runs the full schema. */
  run: LoadRun | null;
};

/** What the lean engine running the form fetches, and when. */
export function LoadingPanel({ run }: Props) {
  useRunVersion(run);
  return (
    <section className="fc-lab-load" aria-label="Lean loading">
      {!run && <p className="fc-lab-panel__sub">{FULL_NOTE}</p>}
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
