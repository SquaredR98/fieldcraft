import { createContext, useContext, type ReactNode } from "react";

/** What the form is waiting for, if anything. */
export type FormLoading = {
  status: "ready" | "loading" | "error";
  /** `content`: the step's text (lean engine); `fields`: field components' code. */
  reason: "content" | "fields" | null;
  retry: () => void;
  /** How long a load runs before the skeleton shows, in ms (from `layout.loading.delay`). */
  delayMs: number;
};

const ready: FormLoading = { status: "ready", reason: null, retry: () => {}, delayMs: 150 };
const LoadingContext = createContext<FormLoading>(ready);

export function LoadingProvider({ value, children }: { value: FormLoading; children: ReactNode }) {
  return <LoadingContext.Provider value={value}>{children}</LoadingContext.Provider>;
}

/** Whether the nearest form is waiting for text or field code, and why. */
export function useFormLoading(): FormLoading {
  return useContext(LoadingContext);
}

/**
 * Set inside the copy of the skeleton that fades out over an arriving step.
 * `text`: the skeleton showed known text as text (field code was loading);
 * `bars`: it showed bars (the text itself was loading). The copy matches.
 */
export type Ghost = "text" | "bars" | null;

const GhostContext = createContext<Ghost>(null);

export function GhostProvider({ mode, children }: { mode: "text" | "bars"; children: ReactNode }) {
  return <GhostContext.Provider value={mode}>{children}</GhostContext.Provider>;
}

export function useGhost(): Ghost {
  return useContext(GhostContext);
}
