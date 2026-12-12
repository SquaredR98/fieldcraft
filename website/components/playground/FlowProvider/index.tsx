"use client";

import { useEffect, type ReactNode } from "react";
import type { Scenario } from "@squaredr/fieldcraft-scenarios";
import { useFlow } from "@/hooks/playground/useFlow";
import { FlowContext } from "@/hooks/playground/useFlowContext";
import { usePlaygroundShell } from "@/hooks/playground/usePlaygroundShell";

type Props = { scenario: Scenario; children: ReactNode };

export function FlowProvider({ scenario, children }: Props) {
  const flow = useFlow(scenario);
  const { onRestart } = usePlaygroundShell();
  const { restart } = flow;
  useEffect(() => {
    onRestart(restart);
    return () => onRestart(null);
  }, [onRestart, restart]);
  return <FlowContext.Provider value={flow}>{children}</FlowContext.Provider>;
}
