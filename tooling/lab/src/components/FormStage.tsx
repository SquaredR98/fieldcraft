import { FormEngineRenderer } from "@squaredr/fieldcraft-react";
import type { FormEngine, FormEngineTheme } from "@squaredr/fieldcraft-core";
import type { Scenario } from "@squaredr/fieldcraft-scenarios";

type Props = {
  scenario: Scenario;
  /** Changing it remounts the renderer, i.e. a fresh engine. */
  runKey: number;
  onReady: (engine: FormEngine) => void;
  theme?: FormEngineTheme;
};

export function FormStage({ scenario, runKey, onReady, theme }: Props) {
  return (
    <section className="fc-lab-stage" aria-label="Form">
      <div className="fc-lab-stage__frame">
        <FormEngineRenderer
          key={`${scenario.id}:${runKey}`}
          schema={scenario.schema}
          initialValues={scenario.initialValues}
          onReady={onReady}
          theme={theme}
        />
      </div>
    </section>
  );
}
