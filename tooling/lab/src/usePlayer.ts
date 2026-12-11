import { useCallback, useEffect, useRef, useState } from "react";
import type { FormEngine } from "@squaredr/fieldcraft-core";
import { applyStep, type Scenario, type StepResult } from "@squaredr/fieldcraft-scenarios";
import type { StepActions } from "./components/StepControls";
import { resolveSelection, toSearch, type Selection } from "./url-state";

/** Engine lifecycle: a fresh engine per run, replayed to a target step once ready. */
function useRun(scenarios: Scenario[]) {
  const [selection, setSelection] = useState<Selection>(() =>
    resolveSelection(scenarios, window.location.search),
  );
  const [results, setResults] = useState<StepResult[]>([]);
  const [runKey, setRunKey] = useState(0);
  const [liveEngine, setLiveEngine] = useState<FormEngine | null>(null);

  // The engine the renderer handed us, and how many steps to replay onto it.
  const engineRef = useRef<FormEngine | null>(null);
  const replayToRef = useRef(selection.step);
  const { scenario } = selection;

  const restart = useCallback((next: Scenario, step: number) => {
    replayToRef.current = step;
    engineRef.current = null;
    setLiveEngine(null);
    setResults([]);
    setSelection({ scenario: next, step });
    setRunKey((k) => k + 1);
  }, []);

  const onReady = useCallback(
    (engine: FormEngine) => {
      // StrictMode runs the renderer's mount effect twice with the same engine.
      if (engineRef.current === engine) {
        return;
      }
      engineRef.current = engine;
      setLiveEngine(engine);
      setResults(scenario.steps.slice(0, replayToRef.current).map((s) => applyStep(engine, s)));
    },
    [scenario],
  );

  return { scenario, results, setResults, runKey, liveEngine, engineRef, restart, onReady };
}

type Run = ReturnType<typeof useRun>;

/** Browser back/forward, and selecting a scenario (which adds a history entry). */
function useHistory(scenarios: Scenario[], restart: Run["restart"]) {
  useEffect(() => {
    const onPop = () => {
      const next = resolveSelection(scenarios, window.location.search);
      restart(next.scenario, next.step);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [scenarios, restart]);

  return useCallback(
    (id: string) => {
      window.history.pushState(null, "", toSearch({ scenarioId: id, step: 0 }));
      restart(resolveSelection(scenarios, window.location.search).scenario, 0);
    },
    [scenarios, restart],
  );
}

/** Step / Play / Reset / Go to. Stepping replaces the URL rather than adding history. */
function useActions(run: Run): StepActions {
  const { scenario, results, setResults, engineRef, restart } = run;

  const writeStep = (step: number) => {
    window.history.replaceState(null, "", toSearch({ scenarioId: scenario.id, step }));
  };

  const applyThrough = (target: number) => {
    const engine = engineRef.current;
    if (!engine) {
      return;
    }
    const added = scenario.steps.slice(results.length, target).map((s) => applyStep(engine, s));
    setResults([...results, ...added]);
    writeStep(target);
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

/** Everything the Lab view needs to drive a scenario against the real renderer. */
export function usePlayer(scenarios: Scenario[]) {
  const run = useRun(scenarios);
  const select = useHistory(scenarios, run.restart);
  const actions = useActions(run);
  return { ...run, select, actions };
}
