"use client";

import { useCallback, useMemo, useRef, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { useNarrowScreen } from "@/hooks/home/useNarrowScreen";
import { PlaygroundShellContext, type PlaygroundShell as Shell } from "@/hooks/playground/usePlaygroundShell";
import { useViewTransition } from "@/hooks/playground/useViewTransition";
import { DEFAULT_STAGE, type Stage } from "@/lib/playground/stage";
import type { Scheme } from "@/lib/playground/theme";
import { playgroundHref, readPlaygroundPath } from "@/utils/playground/route";
import { ControlsSheet } from "../ControlsSheet";
import { PlaygroundControls } from "../PlaygroundControls";
import { PlaygroundHeader } from "../PlaygroundHeader";
import { StageControls } from "../StageControls";
import "@squaredr/fieldcraft/react/styles.css";
import "./styles.css";

type Props = { children: ReactNode };

export function PlaygroundShell({ children }: Props) {
  const pathname = usePathname();
  const route = readPlaygroundPath(pathname);
  // Phones: the list is a drawer behind the menu button, the switches a floating sheet.
  const compact = useNarrowScreen();
  const [navOpen, setNavOpen] = useState(false);
  const [navPath, setNavPath] = useState(pathname);
  if (pathname !== navPath) {
    setNavPath(pathname);
    setNavOpen(false);
  }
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

  // Phones preview as a phone; the device picked on a wide screen comes back there.
  const shownStage = useMemo<Stage>(() => (compact ? { ...stage, device: "phone" } : stage), [compact, stage]);
  const shell = useMemo<Shell>(
    () => ({ stage: shownStage, setStage, scheme, onRestart }),
    [shownStage, scheme, onRestart],
  );

  const controls = (
    <PlaygroundControls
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
          showDevice={!compact}
        />
      }
    />
  );
  const hasList = route.view !== "present";

  return (
    <PlaygroundShellContext.Provider value={shell}>
      <div
        className="fc-pg"
        data-scheme={scheme}
        data-view={route.view}
        data-compact={compact ? "" : undefined}
        data-nav={compact && navOpen ? "open" : undefined}
      >
        <PlaygroundHeader
          controls={compact ? null : controls}
          menu={compact && hasList ? { open: navOpen, onToggle: () => setNavOpen((o) => !o) } : undefined}
        />
        <div className="fc-pg-body">{children}</div>
        {compact && navOpen && (
          <button type="button" className="fc-pg-scrim" aria-label="Close the list" onClick={() => setNavOpen(false)} />
        )}
        {compact && <ControlsSheet>{controls}</ControlsSheet>}
      </div>
    </PlaygroundShellContext.Provider>
  );
}
