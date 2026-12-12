import type { FormEngineTheme } from "@squaredr/fieldcraft";
import type { Flow } from "@/hooks/playground/useFlow";
import type { Stage } from "@/lib/playground/stage";
import { splitTitle } from "@/utils/playground/scenario-groups";
import { DeviceFrame } from "../DeviceFrame";
import { PathStrip } from "../PathStrip";
import "./styles.css";

type Props = { flow: Flow; theme: FormEngineTheme; stage: Stage };

export function StudioStage({ flow, theme, stage }: Props) {
  const { engine, scenario } = flow;
  return (
    <main className="fc-pg-stage">
      {engine && (
        <PathStrip
          engine={engine}
          schema={scenario.schema}
          via={flow.via}
          title={splitTitle(scenario.title).label}
        />
      )}
      <div key={flow.runId} className="fc-pg-stage__canvas fc-pg-enter">
        <DeviceFrame engine={engine} runId={flow.runId} theme={theme} stage={stage} />
      </div>
    </main>
  );
}
