"use client";

import { useLoadRunVersion } from "@/hooks/playground/useLoadRunVersion";
import type { LoadRun, Totals } from "@/utils/playground/loading";
import { ContentMap } from "./ContentMap";
import { RequestLog } from "./RequestLog";
import "./styles.css";

type Props = { run: LoadRun | null };

const kb = (bytes: number) => `${(bytes / 1024).toFixed(1)} KB`;

type SummaryProps = { status: string; totals: Totals; requests: number; onRetry: () => void };

// Each response repeats the form-level text, so downloaded bytes are not a share of the pack.
function Summary({ status, totals, requests, onRetry }: SummaryProps) {
  const plural = requests === 1 ? "request" : "requests";
  return (
    <div className="fc-pg-load__summary">
      <span className="fc-pg-load__pill" data-status={status}>
        {status}
      </span>
      <strong className="fc-pg-load__figure">{`${totals.loadedIds} of ${totals.totalIds} ids`}</strong>
      <span className="fc-pg-load__figure">
        {kb(totals.loadedBytes)} in {requests} {plural} · whole pack {kb(totals.totalBytes)}
      </span>
      {status === "error" && (
        <button type="button" className="fc-pg-load__retry" onClick={onRetry}>
          Retry
        </button>
      )}
    </div>
  );
}

export function LoadingPanel({ run }: Props) {
  useLoadRunVersion(run);
  return (
    <section className="fc-pg-load" aria-label="Lean loading">
      {!run && (
        <p className="fc-pg-load__note">
          The form runs the full schema, so nothing is fetched. Pick a lean engine above to load each
          step&apos;s text over a simulated network.
        </p>
      )}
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
