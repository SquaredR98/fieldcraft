import { useId, useState } from "react";
import type { Scenario } from "@squaredr/fieldcraft-scenarios";
import { NETWORKS, type Network, type Totals } from "../loading";
import { useLoadRun } from "../useLoadRun";
import { ContentMap } from "./loading/ContentMap";
import { RequestLog } from "./loading/RequestLog";

type Props = {
  scenario: Scenario;
  /** How many of the scenario's steps the Lab has applied. */
  applied: number;
  runKey: number;
  initialNetwork?: Network;
  wait?: (ms: number) => Promise<void>;
  retryDelayMs?: number;
};

const kb = (bytes: number) => `${(bytes / 1024).toFixed(1)} KB`;

function NetworkPicker({ value, onChange }: { value: Network; onChange: (n: Network) => void }) {
  const name = useId();
  return (
    <div className="fc-lab-seg" role="radiogroup" aria-label="Network">
      {(Object.keys(NETWORKS) as Network[]).map((key) => (
        <label key={key} className="fc-lab-seg__option">
          <input
            type="radio"
            name={name}
            value={key}
            checked={value === key}
            onChange={() => onChange(key)}
            aria-label={NETWORKS[key].label.split(" · ")[0]}
          />
          <span>{NETWORKS[key].label}</span>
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

/** What the lean engine fetches, and when, for the scenario on stage. */
export function LoadingPanel({
  scenario,
  applied,
  runKey,
  initialNetwork = "fast",
  ...timing
}: Props) {
  const [network, setNetwork] = useState<Network>(initialNetwork);
  const run = useLoadRun({ scenario, network, runKey, applied, ...timing });

  return (
    <section className="fc-lab-load" aria-label="Lean loading">
      <div className="fc-lab-load__header">
        <h2 className="fc-lab-panel__title">Lean loading</h2>
        <NetworkPicker value={network} onChange={setNetwork} />
        <p className="fc-lab-panel__sub fc-lab-load__sub">
          A lean engine beside the form follows the same steps and fetches each step&apos;s text
          over a simulated network. The form above still runs the full schema.
        </p>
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
