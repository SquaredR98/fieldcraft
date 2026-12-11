import { useEffect, useState } from "react";
import type { FormEngineTheme } from "@squaredr/fieldcraft";
import { createEngine } from "@squaredr/fieldcraft";
import {
  allScenarios,
  isAsyncStep,
  runScenario,
  runScenarioAsync,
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
import { PlayerBar } from "./components/PlayerBar";
import { KeyFacts } from "./components/KeyFacts";
import { DetailsDrawer } from "./components/DetailsDrawer";
import { AddressBar } from "./components/AddressBar";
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

/**
 * Every scenario run once, headless on the 2.0 engine, for the pass marks.
 * Scenarios without draft steps are marked at once; draft steps wait on
 * storage, so every scenario is also run asynchronously and the marks follow.
 */
function usePassMarks(scenarios: Scenario[]): Map<string, boolean> {
  const [marks, setMarks] = useState(
    () =>
      new Map(
        scenarios
          .filter((s) => !s.steps.some(isAsyncStep))
          .map((s) => [s.id, runScenario(s, engine2).passed]),
      ),
  );
  useEffect(() => {
    let current = true;
    void Promise.all(
      scenarios.map(async (s) => [s.id, (await runScenarioAsync(s, engine2)).passed] as const),
    ).then((runs) => {
      if (current) {
        setMarks(new Map(runs));
      }
    });
    return () => {
      current = false;
    };
  }, [scenarios]);
  return marks;
}

type Player = ReturnType<typeof usePlayer>;

/** Pace for Play all: slow enough to read each step. */
const PACE = 1400;

/** The right-hand panel: key facts on top, then Checks, State, Network and Sizes. */
function Side({ player, runId }: { player: Player; runId: string }) {
  const { scenario, results, liveEngine, loadRun, actions } = player;
  return (
    <aside className="fc-lab-side">
      {liveEngine && (
        <KeyFacts
          engine={liveEngine}
          schema={scenario.schema}
          results={results}
          mode={player.mode}
          run={loadRun}
        />
      )}
      {liveEngine && <AddressBar key={runId} engine={liveEngine} />}
      <DetailsDrawer
        defaultTab="checks"
        closable={false}
        tabs={[
          {
            id: "checks",
            label: "Checks",
            content: <StepControls steps={scenario.steps} results={results} actions={actions} />,
          },
          {
            id: "state",
            label: "State",
            content: liveEngine && <Inspector key={runId} engine={liveEngine} />,
          },
          { id: "network", label: "Network", content: <LoadingPanel run={loadRun} /> },
          {
            id: "sizes",
            label: "Sizes",
            content: <SizePanel schema={scenario.schema} gzip={browserGzip} />,
          },
        ]}
      />
    </aside>
  );
}

/** The centre, kept light: the player, what just happened, and the form beside its path. */
function Stage({ player, theme }: { player: Player; theme: FormEngineTheme }) {
  const { scenario, results, runKey, mode, setMode, liveEngine, actions } = player;
  const runId = `${scenario.id}:${runKey}:${mode}`;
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
      <PlayerBar
        steps={scenario.steps}
        results={results}
        schema={scenario.schema}
        actions={{ ...actions, reset }}
        playing={playing}
        onTogglePlay={toggle}
        mode={mode}
        onMode={setMode}
      />
      <Narration scenario={scenario} results={results} />
      <div className="fc-lab-stage-grid">
        <FormStage engine={liveEngine} runId={runId} theme={theme} />
        {liveEngine && <PathMap key={runId} engine={liveEngine} schema={scenario.schema} />}
      </div>
    </div>
  );
}

/** The Lab: self-contained, so a host page can embed it. Styles live under `.fc-lab`. */
export function LabView({ scenarios = allScenarios, syncUrl = true, scheme: hostScheme }: Props) {
  const player = usePlayer(scenarios, syncUrl);
  const { scenario, results, select } = player;
  const passed = usePassMarks(scenarios);
  const systemScheme = useColorScheme();
  const scheme = hostScheme ?? systemScheme;
  const passing = [...passed.values()].filter(Boolean).length;
  const [listOpen, setListOpen] = useState(true);

  return (
    <div className="fc-lab" data-scheme={scheme} data-list={listOpen ? "open" : "closed"}>
      <LabHeader
        passing={passing}
        total={scenarios.length}
        scenarioId={scenario.id}
        step={results.length}
        showPresent={syncUrl}
        listOpen={listOpen}
        onToggleList={() => setListOpen((open) => !open)}
      />
      {listOpen && (
        <ScenarioList
          scenarios={scenarios}
          activeId={scenario.id}
          onSelect={select}
          passed={passed}
        />
      )}
      <Stage player={player} theme={labThemes[scheme]} />
      <Side player={player} runId={`${scenario.id}:${player.runKey}:${player.mode}`} />
    </div>
  );
}
