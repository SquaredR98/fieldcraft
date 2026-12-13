"use client";

import { useEffect } from "react";
import type { FormEngine, FormEngineTheme } from "@squaredr/fieldcraft";
import { layouts, useEngine, type LayoutName } from "@squaredr/fieldcraft/react";
import type { Stage } from "@/lib/playground/stage";
import type { LayoutPick } from "@/utils/playground/layout-selection";
import { DeviceFrame } from "../DeviceFrame";

type Props = {
  pick: LayoutPick;
  theme: FormEngineTheme;
  stage: Stage;
  onEngine: (engine: FormEngine | null) => void;
};

export function LiveLayout({ pick, theme, stage, onEngine }: Props) {
  const { layout, useCase } = pick;
  const engine = useEngine(useCase.schema, { telemetry: false });
  useEffect(() => {
    onEngine(engine);
    return () => onEngine(null);
  }, [engine, onEngine]);

  // Sections drawn as cards here: the frame around the fields is what is being judged.
  const cardTheme = { ...theme, layout: { ...theme.layout, sectionLayout: "card" as const } };
  return (
    <DeviceFrame
      engine={engine}
      runId={`${layout.id}/${useCase.id}`}
      theme={cardTheme}
      stage={stage}
      override={{ name: useCase.preset ?? layout.id, layout: { ...layouts[useCase.preset ?? (layout.id as LayoutName)], ...useCase.layout } }}
    />
  );
}
