"use client";

import { useId } from "react";
import type { EngineMode, Flow } from "@/hooks/playground/useFlow";
import { NETWORKS, type Network } from "@/utils/playground/loading";
import { AddressBar } from "../AddressBar";
import { LoadingPanel } from "../LoadingPanel";
import "./styles.css";

type Props = { flow: Flow };

const MODES: [EngineMode, string][] = [
  ["full", "Full schema"],
  ...(Object.keys(NETWORKS) as Network[]).map((n): [EngineMode, string] => [n, `Lean · ${NETWORKS[n].label}`]),
];

export function EnginePanel({ flow }: Props) {
  const selectId = useId();
  return (
    <div className="fc-pg-engine">
      <div className="fc-pg-engine__mode">
        <label htmlFor={selectId}>Engine</label>
        <select id={selectId} value={flow.mode} onChange={(e) => flow.setMode(e.target.value as EngineMode)}>
          {MODES.map(([mode, label]) => (
            <option key={mode} value={mode}>
              {label}
            </option>
          ))}
        </select>
        <p className="fc-pg-engine__hint">Switching the engine starts the form again.</p>
      </div>
      <LoadingPanel run={flow.loadRun} />
      {flow.engine && <AddressBar key={flow.runId} engine={flow.engine} via={flow.via} />}
    </div>
  );
}
