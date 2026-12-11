import { allScenarios, type Scenario } from "@squaredr/fieldcraft-scenarios";
import { ScenarioList } from "./components/ScenarioList";
import { FormStage } from "./components/FormStage";
import { StepControls } from "./components/StepControls";
import { Inspector } from "./components/Inspector";
import { SizePanel } from "./components/SizePanel";
import { browserGzip } from "./sizes";
import { usePlayer } from "./usePlayer";

type Props = { scenarios?: Scenario[] };

export function LabView({ scenarios = allScenarios }: Props) {
  const { scenario, results, runKey, liveEngine, onReady, select, actions } = usePlayer(scenarios);

  return (
    <div className="fc-lab">
      <ScenarioList scenarios={scenarios} activeId={scenario.id} onSelect={select} />
      <FormStage scenario={scenario} runKey={runKey} onReady={onReady} />
      <aside className="fc-lab-side">
        <StepControls steps={scenario.steps} results={results} actions={actions} />
        {liveEngine && <Inspector key={runKey} engine={liveEngine} />}
        <SizePanel schema={scenario.schema} gzip={browserGzip} />
      </aside>
    </div>
  );
}
