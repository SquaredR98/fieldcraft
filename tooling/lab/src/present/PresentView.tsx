import { useEffect, useState } from "react";
import { FormEngineRenderer } from "@squaredr/fieldcraft-react";
import { allScenarios, type Scenario } from "@squaredr/fieldcraft-scenarios";
import { usePlayer } from "../usePlayer";
import { BrandMark } from "./BrandMark";
import { EnginePanel } from "./EnginePanel";
import { FORMATS, type PresentSettings } from "./settings";
import { presentTheme } from "./theme";
import { useAutoplay, usePresentKeys } from "./useAutoplay";

type Props = { settings: PresentSettings; scenarios?: Scenario[] };

/** Scale the fixed canvas down to fit a smaller window; never up, so pixels stay exact. */
function useFitScale(width: number, height: number): number {
  const measure = () => Math.min(1, window.innerWidth / width, window.innerHeight / height);
  const [scale, setScale] = useState(measure);
  useEffect(() => {
    const onResize = () => setScale(measure());
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  });
  return scale;
}

export function PresentView({ settings, scenarios = allScenarios }: Props) {
  const player = usePlayer(scenarios);
  const { scenario, results, runKey, liveEngine, onReady } = player;
  const { toggle } = useAutoplay(player, settings);
  usePresentKeys(player, toggle);
  const { width, height } = FORMATS[settings.format];
  const scale = useFitScale(width, height);
  // Only the step just applied: an earlier step's note would describe the wrong moment.
  const caption = results.at(-1)?.step.note ?? scenario.description;

  return (
    <div className="fc-present-backdrop">
      <div
        className={`fc-present fc-present--${settings.format}`}
        style={{ width, height, transform: `scale(${scale})` }}
        data-present-ready={liveEngine ? "1" : undefined}
      >
        <header className="fc-present__bar">
          <BrandMark />
          <span className="fc-present-label">{scenario.title}</span>
        </header>

        <main className="fc-present__panels">
          <section className="fc-present__form" aria-label="Form">
            <span className="fc-present-label fc-present-label--live">
              Live · FieldCraft renderer
            </span>
            <div className="fc-present__form-body">
              <FormEngineRenderer
                key={`${scenario.id}:${runKey}`}
                schema={scenario.schema}
                theme={presentTheme}
                onReady={onReady}
              />
            </div>
          </section>
          <section className="fc-present__engine" aria-label="Engine">
            <span className="fc-present-label">The engine</span>
            {liveEngine && <EnginePanel engine={liveEngine} schema={scenario.schema} />}
          </section>
        </main>

        <footer className="fc-present__caption">
          <span className="fc-present-label">
            Step {results.length} / {scenario.steps.length}
          </span>
          <p className="fc-present__caption-text">{caption}</p>
        </footer>
      </div>
    </div>
  );
}
