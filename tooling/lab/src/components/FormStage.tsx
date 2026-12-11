import { FormEngineRenderer } from "@squaredr/fieldcraft-react";
import type { FormEngine } from "@squaredr/fieldcraft-core";
import type { Scenario } from "@squaredr/fieldcraft-scenarios";

type Props = {
  scenario: Scenario;
  /** Changing it remounts the renderer, i.e. a fresh engine. */
  runKey: number;
  onReady: (engine: FormEngine) => void;
};

export function FormStage({ scenario, runKey, onReady }: Props) {
  return (
    <section className="fc-lab-stage" aria-label="Form">
      <header className="fc-lab-stage__header">
        <h1 className="fc-lab-stage__title">{scenario.title}</h1>
        {scenario.description && (
          <p className="fc-lab-stage__description">{scenario.description}</p>
        )}
      </header>
      <div className="fc-lab-stage__frame">
        <FormEngineRenderer
          key={`${scenario.id}:${runKey}`}
          schema={scenario.schema}
          initialValues={scenario.initialValues}
          onReady={onReady}
        />
      </div>
    </section>
  );
}
