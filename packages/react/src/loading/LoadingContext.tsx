import { createContext, useContext, type ReactNode } from "react";

/** What the form is waiting for, if anything. */
export type FormLoading = {
  status: "ready" | "loading" | "error";
  /** `content`: the step's text (lean engine); `fields`: field components' code. */
  reason: "content" | "fields" | null;
  retry: () => void;
};

const ready: FormLoading = { status: "ready", reason: null, retry: () => {} };
const LoadingContext = createContext<FormLoading>(ready);

export function LoadingProvider({ value, children }: { value: FormLoading; children: ReactNode }) {
  return <LoadingContext.Provider value={value}>{children}</LoadingContext.Provider>;
}

/** Whether the nearest form is waiting for text or field code, and why. */
export function useFormLoading(): FormLoading {
  return useContext(LoadingContext);
}

const GhostContext = createContext(false);

/** Inside it, fields and section text draw as their skeleton: the copy that fades out over an arriving step. */
export function GhostProvider({ children }: { children: ReactNode }) {
  return <GhostContext.Provider value={true}>{children}</GhostContext.Provider>;
}

export function useGhost(): boolean {
  return useContext(GhostContext);
}
