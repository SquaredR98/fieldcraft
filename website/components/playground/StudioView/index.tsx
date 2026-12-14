"use client";

import type { Scenario } from "@squaredr/fieldcraft-scenarios";
import { useFlowContext } from "@/hooks/playground/useFlowContext";
import { usePlaygroundShell } from "@/hooks/playground/usePlaygroundShell";
import { playgroundThemes } from "@/lib/playground/theme";
import { ScenarioList } from "../ScenarioList";
import { SidePanel } from "../SidePanel";
import { StudioStage } from "../StudioStage";

type Props = { scenarios: Scenario[] };

export function StudioView({ scenarios }: Props) {
  const flow = useFlowContext();
  const { stage, scheme } = usePlaygroundShell();
  return (
    <>
      <ScenarioList scenarios={scenarios} activeId={flow.scenario.id} />
      <StudioStage flow={flow} theme={playgroundThemes[scheme]} stage={stage} />
      <SidePanel flow={flow} />
    </>
  );
}
