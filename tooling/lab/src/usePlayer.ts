import { useCallback, useEffect, useRef, useState } from "react";
import { createEngine, type FormEngine } from "@squaredr/fieldcraft";
import { applySteps, type Scenario, type StepResult } from "@squaredr/fieldcraft-scenarios";
import type { StepActions } from "./components/StepControls";
import { createLoadRun, type LoadRun, type Network } from "./loading";
import { resolveSelection, toSearch, type Selection } from "./url-state";

/** What runs the form: the full schema, or the lean engine over a simulated network. */
export type EngineMode = "full" | Network;

type Live = { engine: FormEngine; run: LoadRun | null };

function makeEngine(scenario: Scenario, mode: EngineMode): Live {
  const initialValues = scenario.initialValues;
  if (mode === "full") {
    return {
      engine: createEngine(scenario.schema, { telemetry: false, initialValues }),
      run: null,
    };
  }
  const run = createLoadRun(scenario.schema, { network: mode, initialValues });
  return { engine: run.engine as unknown as FormEngine, run };
}

/**
 * Engine lifecycle: the Lab creates one engine per run (the renderer only
 * draws it), replays the steps onto it, and disposes it when the run ends.
 */
function useRun(scenarios: Scenario[], syncUrl: boolean) {
  const [selection, setSelection] = useState<Selection>(() =>
    resolveSelection(scenarios, syncUrl ? window.location.search : ""),
  );
  const [results, setResults] = useState<StepResult[]>([]);
  const [runKey, setRunKey] = useState(0);
  const [mode, setModeState] = useState<EngineMode>("full");
  const [live, setLive] = useState<Live | null>(null);

  const engineRef = useRef<FormEngine | null>(null);
  const replayToRef = useRef(selection.step);
  // True while a draft step is waiting on storage, so a second click cannot re-apply it.
  const busyRef = useRef(false);
  const resultsRef = useRef(results);
  resultsRef.current = results;
  const { scenario } = selection;

  // Create and dispose as a pair, so Strict Mode's double mount is harmless.
  useEffect(() => {
    const next = makeEngine(scenario, mode);
    engineRef.current = next.engine;
    busyRef.current = false;
    setLive(next);
    setResults([]);
    applySteps(next.engine, scenario.steps.slice(0, replayToRef.current), (replayed) => {
      // A draft step may finish after the run ended; its results belong to that run.
      if (engineRef.current === next.engine) {
        setResults(replayed);
      }
    });
    return () => {
      // A run's drafts belong to that run; leave none behind in the browser.
      void next.engine.clearDraft();
      next.run?.dispose();
      if (engineRef.current === next.engine) {
        engineRef.current = null;
      }
    };
  }, [scenario, runKey, mode]);

  const restart = useCallback((nextScenario: Scenario, step: number) => {
    replayToRef.current = step;
    setSelection({ scenario: nextScenario, step });
    setRunKey((k) => k + 1);
  }, []);

  /** Switch what runs the form, staying on the same step. */
  const setMode = useCallback((next: EngineMode) => {
    replayToRef.current = resultsRef.current.length;
    setModeState(next);
  }, []);

  return {
    scenario,
    results,
    setResults,
    runKey,
    mode,
    setMode,
    liveEngine: live?.engine ?? null,
    loadRun: live?.run ?? null,
    engineRef,
    busyRef,
    restart,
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
