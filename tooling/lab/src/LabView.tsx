import { useMemo } from "react";
import type { FormEngineTheme } from "@squaredr/fieldcraft-core";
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
import { StageHeader } from "./components/StageHeader";
import { Narration } from "./components/story/Narration";
import { PathMap } from "./components/story/PathMap";
import { useAutoplay } from "./present/useAutoplay";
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

type Player = ReturnType<typeof usePlayer>;

/** Pace for Play all: slow enough to read each step. */
const PACE = 1400;

/** The centre: what is happening, the real form, its path map, and lean loading. */
function Stage({ player, theme }: { player: Player; theme: FormEngineTheme }) {
  const { scenario, results, runKey, liveEngine, onReady, actions } = player;
  const { playing, toggle } = useAutoplay(player, { pace: PACE, autoplay: false });
  const reset = () => {
    if (playing) {
      toggle();
    }
    actions.reset();
  };

  return (
    <div className="fc-lab-main">
      <StageHeader scenario={scenario} />
      <Narration
        scenario={scenario}
        results={results}
        actions={{ ...actions, reset }}
        engine={liveEngine}
        playing={playing}
        onTogglePlay={toggle}
      />
      <div className="fc-lab-stage-grid">
        <FormStage scenario={scenario} runKey={runKey} onReady={onReady} theme={theme} />
        {liveEngine && <PathMap key={runKey} engine={liveEngine} schema={scenario.schema} />}
      </div>
      <LoadingPanel scenario={scenario} applied={results.length} runKey={runKey} />
    </div>
  );
}

/** The Lab: self-contained, so a host page can embed it. Styles live under `.fc-lab`. */
export function LabView({ scenarios = allScenarios, syncUrl = true, scheme: hostScheme }: Props) {
  const player = usePlayer(scenarios, syncUrl);
  const { scenario, results, runKey, liveEngine, select, actions } = player;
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
      <Stage player={player} theme={labThemes[scheme]} />
      <aside className="fc-lab-side">
        <StepControls steps={scenario.steps} results={results} actions={actions} />
        <details className="fc-lab-fold">
          <summary>Raw engine state</summary>
          {liveEngine && <Inspector key={runKey} engine={liveEngine} />}
        </details>
        <details className="fc-lab-fold">
          <summary>Payload sizes</summary>
          <SizePanel schema={scenario.schema} gzip={browserGzip} />
        </details>
      </aside>
    </div>
  );
}
