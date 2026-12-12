"use client";

import { useId, useState } from "react";
import type { Flow } from "@/hooks/playground/useFlow";
import { browserGzip } from "@/utils/playground/sizes";
import { EnginePanel } from "../EnginePanel";
import { LogPanel } from "../LogPanel";
import { SchemaPanel } from "../SchemaPanel";
import { SizePanel } from "../SizePanel";
import { ValuesPanel } from "../ValuesPanel";
import "./styles.css";

type Tab = "values" | "log" | "schema" | "engine";
const TABS: { id: Tab; label: string }[] = [
  { id: "values", label: "Values" },
  { id: "log", label: "Log" },
  { id: "schema", label: "Schema" },
  { id: "engine", label: "Engine" },
];

type Props = { flow: Flow };

export function SidePanel({ flow }: Props) {
  const [open, setOpen] = useState<Tab>("values");
  const base = useId();
  const { engine, log, sent, scenario } = flow;

  return (
    <aside className="fc-pg-side" aria-label="Developer panel">
      <div className="fc-pg-tabs" role="tablist" aria-label="Developer panel">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            id={`${base}-${t.id}`}
            aria-selected={open === t.id}
            aria-controls={`${base}-panel`}
            className="fc-pg-tabs__tab"
            onClick={() => setOpen(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div
        key={open}
        role="tabpanel"
        id={`${base}-panel`}
        aria-labelledby={`${base}-${open}`}
        className="fc-pg-side__panel fc-pg-enter"
      >
        {open === "values" && engine && <ValuesPanel engine={engine} sent={sent} />}
        {open === "log" && <LogPanel key={flow.runId} log={log} />}
        {open === "schema" && (
          <div className="fc-pg-side__stack">
            <SizePanel schema={scenario.schema} gzip={browserGzip} />
            <SchemaPanel schema={scenario.schema} />
          </div>
        )}
        {open === "engine" && <EnginePanel flow={flow} />}
      </div>
    </aside>
  );
}
