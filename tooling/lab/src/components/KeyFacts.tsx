import { useMemo, useSyncExternalStore } from "react";
import type { FormEngine, FormEngineSchema } from "@squaredr/fieldcraft";
import type { StepResult } from "@squaredr/fieldcraft-scenarios";
import { NETWORKS, type LoadRun } from "../loading";
import { pathModel } from "../story";
import { useEngineState } from "../useEngineState";
import type { EngineMode } from "../usePlayer";

type Props = {
  engine: FormEngine;
  schema: FormEngineSchema;
  results: StepResult[];
  mode: EngineMode;
  run: LoadRun | null;
};

function useRunVersion(run: LoadRun | null): void {
  const subscribe = useMemo(() => (run ? run.subscribe : () => () => {}), [run]);
  const version = useMemo(() => (run ? run.version : () => -1), [run]);
  useSyncExternalStore(subscribe, version, version);
}

/** Only for a lean engine: the player bar already says when it is the full schema. */
function leanFact(mode: EngineMode, run: LoadRun | null): string | null {
  if (mode === "full" || !run) {
    return null;
  }
  const { loadedIds, totalIds } = run.totals();
  return `${NETWORKS[mode].label} · ${loadedIds}/${totalIds} ids loaded`;
}

/** The few facts worth seeing at a glance; everything else is in Details. */
export function KeyFacts({ engine, schema, results, mode, run }: Props) {
  const state = useEngineState(engine);
  useRunVersion(run);
  const checks = results.flatMap((r) => r.checks);
  const passed = checks.filter((c) => c.passed).length;
  const failing = results.some((r) => !r.passed);
  const trail = pathModel(schema, state, (id) => engine.isFieldVisible(id)).trail;
  const lean = leanFact(mode, run);

  return (
    <dl className="fc-lab-facts" aria-label="Key facts">
      <div data-ok={!failing}>
        <dt>Checks</dt>
        <dd>
          {failing ? "✗" : "✓"} {passed}/{checks.length}
        </dd>
      </div>
      <div>
        <dt>Path</dt>
        <dd>{trail.length > 0 ? trail.map((t) => t.label).join(" → ") : "—"}</dd>
      </div>
      {lean && (
        <div>
          <dt>Lean</dt>
          <dd>{lean}</dd>
        </div>
      )}
    </dl>
  );
}
