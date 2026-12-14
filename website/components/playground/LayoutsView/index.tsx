"use client";

import { useEffect, useState } from "react";
import type { FormEngine } from "@squaredr/fieldcraft";
import { usePlaygroundShell } from "@/hooks/playground/usePlaygroundShell";
import { playgroundThemes } from "@/lib/playground/theme";
import { pickLayout } from "@/utils/playground/layout-selection";
import { LayoutInfo } from "../LayoutInfo";
import { LayoutList } from "../LayoutList";
import { LayoutsStage } from "../LayoutsStage";

type Props = { layoutId: string; caseId: string };

export function LayoutsView({ layoutId, caseId }: Props) {
  const pick = pickLayout(layoutId, caseId);
  const { stage, scheme, onRestart } = usePlaygroundShell();
  const [engine, setEngine] = useState<FormEngine | null>(null);
  const [run, setRun] = useState(0);
  useEffect(() => {
    onRestart(() => setRun((n) => n + 1));
    return () => onRestart(null);
  }, [onRestart]);

  return (
    <>
      <LayoutList activeId={pick.layout.id} />
      <LayoutsStage
        key={run}
        pick={pick}
        theme={playgroundThemes[scheme]}
        stage={stage}
        onEngine={setEngine}
      />
      <LayoutInfo pick={pick} engine={engine} />
    </>
  );
}
