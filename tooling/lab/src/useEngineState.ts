import { useMemo, useSyncExternalStore } from "react";
import type { FormEngine, FormState } from "@squaredr/fieldcraft-core";

/** The live engine's state, re-rendering on every change. */
export function useEngineState(engine: FormEngine): FormState {
  const subscribe = useMemo(() => (onChange: () => void) => engine.subscribe(onChange), [engine]);
  const getSnapshot = useMemo(() => () => engine.getState(), [engine]);
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
