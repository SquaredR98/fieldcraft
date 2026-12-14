"use client";

import { useMemo, useSyncExternalStore } from "react";
import type { LoadRun } from "@/utils/playground/loading";

export function useLoadRunVersion(run: LoadRun | null): void {
  const subscribe = useMemo(() => (run ? run.subscribe : () => () => {}), [run]);
  const version = useMemo(() => (run ? run.version : () => -1), [run]);
  useSyncExternalStore(subscribe, version, version);
}
