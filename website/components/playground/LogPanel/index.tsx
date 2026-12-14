"use client";

import { useState } from "react";
import type { LogEntry } from "@/hooks/playground/useFlow";
import "./styles.css";

type Props = { log: LogEntry[] };

export function LogPanel({ log }: Props) {
  const [seen] = useState(() => Math.max(0, ...log.map((e) => e.id)));
  return (
    <ol aria-label="Engine log">
      {log.map((entry) => (
        <li
          key={entry.id}
          className="fc-pg-log__row"
          data-source={entry.source}
          data-fresh={entry.id > seen ? "" : undefined}
        >
          <span className="fc-pg-log__source">{entry.source}</span>
          <code className="fc-pg-log__call">{entry.call}</code>
          <span className="fc-pg-log__note">{entry.note}</span>
        </li>
      ))}
    </ol>
  );
}
