import type { RequestEntry } from "../../loading";

type Props = { requests: RequestEntry[] };

const ms = (value: number) => `${Math.round(value)} ms`;
const bytes = (value: number) => (value < 1024 ? `${value} B` : `${(value / 1024).toFixed(1)} KB`);

/** Each request on a shared time axis, so prefetch overlapping the respondent shows. */
export function RequestLog({ requests }: Props) {
  if (requests.length === 0) {
    return <p className="fc-lab-log__empty">No requests yet.</p>;
  }
  const end = Math.max(1, ...requests.map((r) => r.endedAt ?? r.startedAt));

  return (
    <ol className="fc-lab-log">
      {requests.map((r) => {
        const left = (r.startedAt / end) * 100;
        const width = Math.max(1.5, (((r.endedAt ?? end) - r.startedAt) / end) * 100);
        return (
          <li
            key={r.n}
            className="fc-lab-log__row"
            data-outcome={r.outcome}
            aria-label={`Request ${r.n}`}
          >
            <span className="fc-lab-log__n">#{r.n}</span>
            <code className="fc-lab-log__ids">{r.ids.join(" · ")}</code>
            <span className="fc-lab-log__track" aria-hidden="true">
              <i className="fc-lab-log__bar" style={{ left: `${left}%`, width: `${width}%` }} />
            </span>
            <span className="fc-lab-log__meta">
              {r.outcome === "pending" && "…"}
              {r.outcome === "failed" && "failed"}
              {r.outcome === "ok" &&
                `${bytes(r.bytes ?? 0)} · ${ms((r.endedAt ?? 0) - r.startedAt)}`}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
