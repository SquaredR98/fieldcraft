import { FormRenderer } from "@squaredr/fieldcraft/react";
import type { FormEngine, FormEngineTheme } from "@squaredr/fieldcraft";

type Props = {
  /** The run's engine. The Lab creates it; the renderer only draws it. */
  engine: FormEngine | null;
  /** Changes with every new run, so the renderer starts fresh. */
  runId: string;
  theme?: FormEngineTheme;
};

export function FormStage({ engine, runId, theme }: Props) {
  return (
    <section className="fc-lab-stage" aria-label="Form">
      <div className="fc-lab-stage__frame">
        {engine && <FormRenderer key={runId} engine={engine} theme={theme} />}
      </div>
    </section>
  );
}
