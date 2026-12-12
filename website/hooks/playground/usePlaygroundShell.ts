"use client";

import { createContext, useContext } from "react";
import type { Stage } from "@/lib/playground/stage";
import type { Scheme } from "@/lib/playground/theme";

export type PlaygroundShell = {
  stage: Stage;
  setStage: (stage: Stage) => void;
  scheme: Scheme;
  /** The view on screen registers what the header's Restart does. */
  onRestart: (restart: (() => void) | null) => void;
};

export const PlaygroundShellContext = createContext<PlaygroundShell | null>(null);

export function usePlaygroundShell(): PlaygroundShell {
  const shell = useContext(PlaygroundShellContext);
  if (!shell) throw new Error("usePlaygroundShell must be used inside <PlaygroundShell>");
  return shell;
}
