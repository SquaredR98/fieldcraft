import type { RequestEntry } from "@/utils/playground/loading";

type Props = { requests: RequestEntry[] };

const ms = (value: number) => `${Math.round(value)} ms`;
const bytes = (value: number) => (value < 1024 ? `${value} B` : `${(value / 1024).toFixed(1)} KB`);

export function RequestLog({ requests }: Props) {
  if (requests.length === 0) {
    return <p className="fc-pg-requests__empty">No requests yet.</p>;
  }
  const end = Math.max(1, ...requests.map((r) => r.endedAt ?? r.startedAt));

  return (
    <ol className="fc-pg-requests">
      {requests.map((r) => {
        const left = (r.startedAt / end) * 100;
        const width = Math.max(1.5, (((r.endedAt ?? end) - r.startedAt) / end) * 100);
        return (
          <li key={r.n} className="fc-pg-requests__row" data-outcome={r.outcome} aria-label={`Request ${r.n}`}>
            <span className="fc-pg-requests__n">#{r.n}</span>
            <code className="fc-pg-requests__ids">{r.ids.join(" · ")}</code>
            <span className="fc-pg-requests__track" aria-hidden="true">
              <i className="fc-pg-requests__bar" style={{ left: `${left}%`, width: `${width}%` }} />
            </span>
            <span className="fc-pg-requests__meta">
              {r.outcome === "pending" && "…"}
              {r.outcome === "failed" && "failed"}
              {r.outcome === "ok" && `${bytes(r.bytes ?? 0)} · ${ms((r.endedAt ?? 0) - r.startedAt)}`}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
