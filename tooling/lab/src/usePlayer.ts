import { useCallback, useEffect, useRef, useState } from "react";
import type { FormEngine } from "@squaredr/fieldcraft-core";
import { applySteps, type Scenario, type StepResult } from "@squaredr/fieldcraft-scenarios";
import type { StepActions } from "./components/StepControls";
import { resolveSelection, toSearch, type Selection } from "./url-state";
import { engineBehind } from "./engine-shim";

/** Engine lifecycle: a fresh engine per run, replayed to a target step once ready. */
function useRun(scenarios: Scenario[], syncUrl: boolean) {
  const [selection, setSelection] = useState<Selection>(() =>
    resolveSelection(scenarios, syncUrl ? window.location.search : ""),
  );
  const [results, setResults] = useState<StepResult[]>([]);
  const [runKey, setRunKey] = useState(0);
  const [liveEngine, setLiveEngine] = useState<FormEngine | null>(null);

  // The engine the renderer handed us, and how many steps to replay onto it.
  const engineRef = useRef<FormEngine | null>(null);
  const replayToRef = useRef(selection.step);
  // True while a draft step is waiting on storage, so a second click cannot re-apply it.
  const busyRef = useRef(false);
  const { scenario } = selection;

  const restart = useCallback((next: Scenario, step: number) => {
    replayToRef.current = step;
    // A run's drafts belong to that run; leave none behind in the browser.
    void engineRef.current?.clearDraft();
    engineRef.current = null;
    busyRef.current = false;
    setLiveEngine(null);
    setResults([]);
    setSelection({ scenario: next, step });
    setRunKey((k) => k + 1);
  }, []);

  const onReady = useCallback(
    (wrapper: FormEngine) => {
      // The renderer hands over a 1.x-only wrapper; use the real 2.0 engine behind it.
      const engine = (engineBehind(wrapper) as unknown as FormEngine | undefined) ?? wrapper;
      // StrictMode runs the renderer's mount effect twice with the same engine.
      if (engineRef.current === engine) {
        return;
      }
      engineRef.current = engine;
      setLiveEngine(engine);
      applySteps(engine, scenario.steps.slice(0, replayToRef.current), (replayed) => {
        // A draft step may finish after a restart; its results belong to the old run.
        if (engineRef.current === engine) {
          setResults(replayed);
        }
      });
    },
    [scenario],
  );

  return {
    scenario,
    results,
    setResults,
    runKey,
    liveEngine,
    engineRef,
    busyRef,
    restart,
    onReady,
    syncUrl,
  };
}

type Run = ReturnType<typeof useRun>;

/** Browser back/forward, and selecting a scenario (which adds a history entry when synced). */
function useHistory(scenarios: Scenario[], restart: Run["restart"], syncUrl: boolean) {
  useEffect(() => {
    if (!syncUrl) {
      return;
    }
    const onPop = () => {
      const next = resolveSelection(scenarios, window.location.search);
      restart(next.scenario, next.step);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [scenarios, restart, syncUrl]);

  return useCallback(
    (id: string) => {
      if (syncUrl) {
        window.history.pushState(null, "", toSearch({ scenarioId: id, step: 0 }));
      }
      restart(scenarios.find((s) => s.id === id) ?? scenarios[0], 0);
    },
    [scenarios, restart, syncUrl],
  );
}

/** Step / Play / Reset / Go to. Stepping replaces the URL rather than adding history. */
function useActions(run: Run): StepActions {
  const { scenario, results, setResults, engineRef, busyRef, restart, syncUrl } = run;

  const writeStep = (step: number) => {
    if (!syncUrl) {
      return;
    }
    window.history.replaceState(null, "", toSearch({ scenarioId: scenario.id, step }));
  };

  const applyThrough = (target: number) => {
    const engine = engineRef.current;
    if (!engine || busyRef.current) {
      return;
    }
    busyRef.current = true;
    // Synchronous unless a draft step is in the range.
    applySteps(engine, scenario.steps.slice(results.length, target), (added) => {
      busyRef.current = false;
      if (engineRef.current === engine) {
        setResults([...results, ...added]);
        writeStep(target);
      }
    });
  };

  return {
    step: () => applyThrough(results.length + 1),
    play: () => applyThrough(scenario.steps.length),
    reset: () => {
      writeStep(0);
      restart(scenario, 0);
    },
    goTo: (target) => {
      if (target >= results.length) {
        applyThrough(target);
        return;
      }
      // Never undo: going back replays from a fresh engine.
      writeStep(target);
      restart(scenario, target);
    },
  };
}

/**
 * Everything the Lab view needs to drive a scenario against the real renderer.
 * With `syncUrl` off (embedded in another page) it never reads or writes the URL.
 */
export function usePlayer(scenarios: Scenario[], syncUrl = true) {
  const run = useRun(scenarios, syncUrl);
  const select = useHistory(scenarios, run.restart, syncUrl);
  const actions = useActions(run);
  return { ...run, select, actions };
}
