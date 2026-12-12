"use client";

import { useCallback, useSyncExternalStore } from "react";
import type { FormEngine, FormState } from "@squaredr/fieldcraft";

export function useEngineState(engine: FormEngine): FormState {
  const subscribe = useCallback((onChange: () => void) => engine.subscribe(onChange), [engine]);
  const snapshot = useCallback(() => engine.getState(), [engine]);
  return useSyncExternalStore(subscribe, snapshot, snapshot);
}
