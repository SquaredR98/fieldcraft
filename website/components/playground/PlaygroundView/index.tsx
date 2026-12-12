"use client";

import { useState } from "react";
import type { FormEngine } from "@squaredr/fieldcraft";
import type { Scenario } from "@squaredr/fieldcraft-scenarios";
import { useFlow } from "@/hooks/playground/useFlow";
import { useUrlSync } from "@/hooks/playground/useUrlSync";
import { useViewTransition } from "@/hooks/playground/useViewTransition";
import { DEFAULT_STAGE, type Stage, type View } from "@/lib/playground/stage";
import { playgroundThemes, type Scheme } from "@/lib/playground/theme";
import { pickLayout, type LayoutPick } from "@/utils/playground/layout-selection";
import { LayoutInfo } from "../LayoutInfo";
import { LayoutList } from "../LayoutList";
import { LayoutsStage } from "../LayoutsStage";
import { PlaygroundHeader } from "../PlaygroundHeader";
import { PresentStage } from "../PresentStage";
import { ScenarioList } from "../ScenarioList";
import { SidePanel } from "../SidePanel";
import { StageControls } from "../StageControls";
import { StudioStage } from "../StudioStage";
import "@squaredr/fieldcraft/react/styles.css";
import "./styles.css";

type Props = {
  scenarios: Scenario[];
  initial?: { scenario?: string; view?: View; layout?: string; useCase?: string };
};

export function PlaygroundView({ scenarios, initial = {} }: Props) {
  const flow = useFlow(scenarios, initial.scenario);
  const [view, setView] = useState<View>(initial.view ?? "studio");
  const [stage, setStage] = useState<Stage>(DEFAULT_STAGE);
  const [scheme, setScheme] = useState<Scheme>("dark");
  const [pick, setPick] = useState<LayoutPick>(() => pickLayout(initial.layout, initial.useCase));
  const [layoutEngine, setLayoutEngine] = useState<FormEngine | null>(null);
  const [layoutRun, setLayoutRun] = useState(0);
  const theme = playgroundThemes[scheme];
  const transition = useViewTransition();
  useUrlSync(
    view === "layouts"
      ? { view, layout: pick.layout.id, case: pick.useCase.id }
      : { view, scenario: flow.scenario.id },
  );

  return (
    <div className="fc-pg" data-scheme={scheme} data-view={view}>
      <PlaygroundHeader
        view={view}
        onView={(next) => transition(() => setView(next))}
        scheme={scheme}
        onScheme={(next) => transition(() => setScheme(next))}
        tools={
          <StageControls
            stage={stage}
            onStage={setStage}
            onRestart={view === "layouts" ? () => setLayoutRun((n) => n + 1) : flow.restart}
            showLayout={view !== "layouts"}
          />
        }
      />
      <div className="fc-pg-body">
        {view === "studio" && (
          <>
            <ScenarioList
              scenarios={scenarios}
              activeId={flow.scenario.id}
              onSelect={flow.select}
            />
            <StudioStage flow={flow} theme={theme} stage={stage} />
            <SidePanel flow={flow} />
          </>
        )}
        {view === "present" && <PresentStage flow={flow} theme={theme} stage={stage} />}
        {view === "layouts" && (
          <>
            <LayoutList activeId={pick.layout.id} onSelect={(id) => setPick(pickLayout(id))} />
            <LayoutsStage
              key={layoutRun}
              pick={pick}
              onCase={(id) => setPick(pickLayout(pick.layout.id, id))}
              theme={theme}
              stage={stage}
              onEngine={setLayoutEngine}
            />
            <LayoutInfo pick={pick} engine={layoutEngine} />
          </>
        )}
      </div>
    </div>
  );
}
