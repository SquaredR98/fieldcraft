import { useMemo } from "react";
import { createEngine } from "@squaredr/fieldcraft";
import {
  allScenarios,
  runScenario,
  type EngineFactory,
  type Scenario,
} from "@squaredr/fieldcraft-scenarios";
import { LabHeader } from "./components/LabHeader";
import { ScenarioList } from "./components/ScenarioList";
import { FormStage } from "./components/FormStage";
import { LoadingPanel } from "./components/LoadingPanel";
import { StepControls } from "./components/StepControls";
import { Inspector } from "./components/Inspector";
import { SizePanel } from "./components/SizePanel";
import { labThemes } from "./labTheme";
import { browserGzip } from "./sizes";
import { useColorScheme, type Scheme } from "./useColorScheme";
import { usePlayer } from "./usePlayer";

type Props = {
  scenarios?: Scenario[];
  /**
   * Keep the selected scenario and step in the URL, with browser history.
   * On for the standalone Lab; turn it off when embedding in another page.
   */
  syncUrl?: boolean;
  /** The host's colour scheme. Without it the Lab follows the system setting. */
  scheme?: Scheme;
};

// The 2.0 engine, which the form on stage also runs (see engine-alias.ts).
const engine2: EngineFactory = (schema, options) =>
  createEngine(schema, options) as unknown as ReturnType<EngineFactory>;

/** Every scenario run once, headless on the 2.0 engine, for the pass marks. */
function usePassMarks(scenarios: Scenario[]): Map<string, boolean> {
  return useMemo(
    () => new Map(scenarios.map((s) => [s.id, runScenario(s, engine2).passed])),
    [scenarios],
  );
}

/** The Lab: self-contained, so a host page can embed it. Styles live under `.fc-lab`. */
export function LabView({ scenarios = allScenarios, syncUrl = true, scheme: hostScheme }: Props) {
  const player = usePlayer(scenarios, syncUrl);
  const { scenario, results, runKey, liveEngine, onReady, select, actions } = player;
  const passed = usePassMarks(scenarios);
  const systemScheme = useColorScheme();
  const scheme = hostScheme ?? systemScheme;
  const passing = [...passed.values()].filter(Boolean).length;

  return (
    <div className="fc-lab" data-scheme={scheme}>
      <LabHeader
        passing={passing}
        total={scenarios.length}
        scenarioId={scenario.id}
        step={results.length}
        showPresent={syncUrl}
      />
      <ScenarioList
        scenarios={scenarios}
        activeId={scenario.id}
        onSelect={select}
        passed={passed}
      />
      <div className="fc-lab-main">
        <FormStage
          scenario={scenario}
          runKey={runKey}
          onReady={onReady}
          theme={labThemes[scheme]}
        />
        <LoadingPanel scenario={scenario} applied={results.length} runKey={runKey} />
      </div>
      <aside className="fc-lab-side">
        <StepControls steps={scenario.steps} results={results} actions={actions} />
        {liveEngine && <Inspector key={runKey} engine={liveEngine} />}
        <SizePanel schema={scenario.schema} gzip={browserGzip} />
      </aside>
    </div>
  );
}
