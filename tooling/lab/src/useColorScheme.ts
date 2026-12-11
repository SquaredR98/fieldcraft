import { useSyncExternalStore } from "react";

export type Scheme = "light" | "dark";

const QUERY = "(prefers-color-scheme: dark)";

function subscribe(onChange: () => void): () => void {
  const media = window.matchMedia?.(QUERY);
  media?.addEventListener?.("change", onChange);
  return () => media?.removeEventListener?.("change", onChange);
}

const current = (): Scheme => (window.matchMedia?.(QUERY).matches ? "dark" : "light");

/** The system colour scheme, following changes while the Lab is open. */
export function useColorScheme(): Scheme {
  return useSyncExternalStore(subscribe, current, () => "light");
}
