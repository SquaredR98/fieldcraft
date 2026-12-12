"use client";

import { useFlowContext } from "@/hooks/playground/useFlowContext";
import { usePlaygroundShell } from "@/hooks/playground/usePlaygroundShell";
import { playgroundThemes } from "@/lib/playground/theme";
import { PresentStage } from "../PresentStage";

export function PresentView() {
  const flow = useFlowContext();
  const { stage, scheme } = usePlaygroundShell();
  return <PresentStage flow={flow} theme={playgroundThemes[scheme]} stage={stage} />;
}
