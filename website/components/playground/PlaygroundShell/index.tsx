"use client";

import { useCallback, useMemo, useRef, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { PlaygroundShellContext, type PlaygroundShell as Shell } from "@/hooks/playground/usePlaygroundShell";
import { useViewTransition } from "@/hooks/playground/useViewTransition";
import { DEFAULT_STAGE, type Stage } from "@/lib/playground/stage";
import type { Scheme } from "@/lib/playground/theme";
import { playgroundHref, readPlaygroundPath } from "@/utils/playground/route";
import { PlaygroundHeader } from "../PlaygroundHeader";
import { StageControls } from "../StageControls";
import "@squaredr/fieldcraft/react/styles.css";
import "./styles.css";

type Props = { children: ReactNode };

export function PlaygroundShell({ children }: Props) {
  const route = readPlaygroundPath(usePathname());
  const [stage, setStage] = useState<Stage>(DEFAULT_STAGE);
  const [scheme, setScheme] = useState<Scheme>("dark");
  const transition = useViewTransition();
  const restartRef = useRef<(() => void) | null>(null);
  const onRestart = useCallback((restart: (() => void) | null) => {
    restartRef.current = restart;
  }, []);

  // Studio and Present come back to the scenario last open, even from Layouts.
  const [lastScenario, setLastScenario] = useState(route.scenario);
  if (route.scenario && route.scenario !== lastScenario) setLastScenario(route.scenario);
  const scenario = route.scenario ?? lastScenario;

  const shell = useMemo<Shell>(() => ({ stage, setStage, scheme, onRestart }), [stage, scheme, onRestart]);

  return (
    <PlaygroundShellContext.Provider value={shell}>
      <div className="fc-pg" data-scheme={scheme} data-view={route.view}>
        <PlaygroundHeader
          view={route.view}
          links={{
            studio: playgroundHref("studio", scenario),
            present: playgroundHref("present", scenario),
            layouts: playgroundHref("layouts"),
          }}
          scheme={scheme}
          onScheme={(next) => transition(() => setScheme(next))}
          tools={
            <StageControls
              stage={stage}
              onStage={setStage}
              onRestart={() => restartRef.current?.()}
              showLayout={route.view !== "layouts"}
            />
          }
        />
        <div className="fc-pg-body">{children}</div>
      </div>
    </PlaygroundShellContext.Provider>
  );
}
