import type { FormEngineTheme } from "@squaredr/fieldcraft";
import type { Flow } from "@/hooks/playground/useFlow";
import type { Stage } from "@/lib/playground/stage";
import { captionOf } from "@/utils/playground/caption";
import { splitTitle } from "@/utils/playground/scenario-groups";
import { DeviceFrame } from "../DeviceFrame";
import "./styles.css";

type Props = { flow: Flow; theme: FormEngineTheme; stage: Stage };

export function PresentStage({ flow, theme, stage }: Props) {
  const caption = captionOf(flow.log);
  const title = splitTitle(flow.scenario.title).label;

  return (
    <div className="fc-pg-present">
      <div className="fc-pg-present__copy">
        <p className="fc-pg-eyebrow">Live · FieldCraft renderer</p>
        <h1 className="fc-pg-present__title">{title}</h1>
        {flow.scenario.description && <p className="fc-pg-present__lede">{flow.scenario.description}</p>}
        <div className="fc-pg-caption" role="status" aria-label="What just happened" aria-live="polite">
          <span className="fc-pg-caption__label">What just happened</span>
          <p key={caption?.id ?? "none"} className="fc-pg-caption__text fc-pg-enter">
            {caption?.plain ?? "Fill in the form. What it does will show here."}
          </p>
        </div>
      </div>
      <div className="fc-pg-present__device">
        <DeviceFrame engine={flow.engine} runId={flow.runId} theme={theme} stage={stage} />
      </div>
    </div>
  );
}
