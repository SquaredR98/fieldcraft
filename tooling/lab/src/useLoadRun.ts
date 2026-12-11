import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { FormEngine } from "@squaredr/fieldcraft-core";
import { applyStep, type Scenario } from "@squaredr/fieldcraft-scenarios";
import { createLoadRun, type LoadRun, type Network } from "./loading";

export type LoadRunConfig = {
  scenario: Scenario;
  network: Network;
  /** Changing it starts a fresh run, as the Lab does for the form. */
  runKey: number;
  /** How many of the scenario's steps to apply. */
  applied: number;
  wait?: (ms: number) => Promise<void>;
  retryDelayMs?: number;
};

const noSubscribe = () => () => {};
const noVersion = () => -1;

/** A lean engine run that follows the scenario's steps, re-rendering on every change. */
export function useLoadRun(config: LoadRunConfig): LoadRun | null {
  const { scenario, network, runKey, applied, wait, retryDelayMs } = config;
  const [run, setRun] = useState<LoadRun | null>(null);
  // Steps applied so far, per run: a restart must never apply steps to the old one.
  const progress = useRef<{ run: LoadRun | null; applied: number }>({ run: null, applied: 0 });

  useEffect(() => {
    const next = createLoadRun(scenario.schema, {
      network,
      initialValues: scenario.initialValues,
      wait,
      retryDelayMs,
    });
    setRun(next);
    return () => next.dispose();
  }, [scenario, network, runKey, wait, retryDelayMs]);

  useEffect(() => {
    if (!run) {
      return;
    }
    if (progress.current.run !== run) {
      progress.current = { run, applied: 0 };
    }
    const engine = run.engine as unknown as FormEngine;
    scenario.steps.slice(progress.current.applied, applied).forEach((s) => applyStep(engine, s));
    progress.current.applied = Math.max(progress.current.applied, applied);
  }, [run, applied, scenario]);

  const subscribe = useMemo(() => (run ? run.subscribe : noSubscribe), [run]);
  const version = useMemo(() => (run ? run.version : noVersion), [run]);
  useSyncExternalStore(subscribe, version, version);
  return run;
}
