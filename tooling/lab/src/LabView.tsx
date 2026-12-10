import { useCallback, useEffect, useRef, useState } from "react";
import type { FormEngine } from "@squaredr/fieldcraft-core";
import {
  allScenarios,
  applyStep,
  type Scenario,
  type StepResult,
} from "@squaredr/fieldcraft-scenarios";
import { ScenarioList } from "./components/ScenarioList";
import { FormStage } from "./components/FormStage";
import { StepControls, type StepActions } from "./components/StepControls";
import { Inspector } from "./components/Inspector";
import { resolveSelection, toSearch, type Selection } from "./url-state";

type Props = { scenarios?: Scenario[] };

export function LabView({ scenarios = allScenarios }: Props) {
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

  const writeStep = useCallback(
    (step: number) => {
      window.history.replaceState(null, "", toSearch({ scenarioId: scenario.id, step }));
    },
    [scenario.id],
  );

  /** Fresh engine, then replay `step` steps once it is ready. */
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
      if (engineRef.current === engine) return;
      engineRef.current = engine;
      setLiveEngine(engine);
      const replayed = scenario.steps
        .slice(0, replayToRef.current)
        .map((step) => applyStep(engine, step));
      setResults(replayed);
    },
    [scenario],
  );

  useEffect(() => {
    const onPop = () => {
      const next = resolveSelection(scenarios, window.location.search);
      restart(next.scenario, next.step);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [scenarios, restart]);

  const select = useCallback(
    (id: string) => {
      window.history.pushState(null, "", toSearch({ scenarioId: id, step: 0 }));
      restart(resolveSelection(scenarios, window.location.search).scenario, 0);
    },
    [scenarios, restart],
  );

  const applyThrough = useCallback(
    (target: number) => {
      const engine = engineRef.current;
      if (!engine) return;
      const added = scenario.steps
        .slice(results.length, target)
        .map((step) => applyStep(engine, step));
      setResults([...results, ...added]);
      writeStep(target);
    },
    [scenario, results, writeStep],
  );

  const actions: StepActions = {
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

  return (
    <div className="fc-lab">
      <ScenarioList scenarios={scenarios} activeId={scenario.id} onSelect={select} />
      <FormStage scenario={scenario} runKey={runKey} onReady={onReady} />
      <aside className="fc-lab-side">
        <StepControls steps={scenario.steps} results={results} actions={actions} />
        {liveEngine && <Inspector key={runKey} engine={liveEngine} />}
      </aside>
    </div>
  );
}
