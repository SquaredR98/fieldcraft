"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  createEngine,
  type FormEngine,
  type FormEngineSchema,
  type FormResponse,
  type FormState,
} from "@squaredr/fieldcraft";
import type { Scenario } from "@squaredr/fieldcraft-scenarios";
import { describeChange, type Change } from "@/utils/playground/changes";
import { createLoadRun, type LoadRun, type Network } from "@/utils/playground/loading";

export type Source = "form" | "path" | "url" | "engine";

export type LogEntry = Omit<Change, "kind"> & {
  kind: Change["kind"] | "start";
  id: number;
  batch: number;
  source: Source;
};

export type EngineMode = "full" | Network;

type Run = { engine: FormEngine; schema: FormEngineSchema; loadRun: LoadRun | null };

const MAX_LOG = 60;

function startEntry(schema: FormEngineSchema): LogEntry {
  const sections = schema.sections.length;
  return {
    kind: "start",
    key: "start",
    id: 0,
    batch: 0,
    source: "engine",
    call: "createEngine(schema)",
    note: `${sections} section${sections === 1 ? "" : "s"}`,
    plain: "",
  };
}

function append(log: LogEntry[], entries: LogEntry[]): LogEntry[] {
  let next = log;
  for (const entry of entries) {
    const [last, ...rest] = next;
    const sameField =
      last && entry.kind === "value" && last.key === entry.key && last.source === entry.source;
    next = sameField ? [{ ...entry, id: last.id }, ...rest] : [entry, ...next];
  }
  return next.slice(0, MAX_LOG);
}

export function useFlow(scenarios: Scenario[], initialId?: string) {
  const [scenarioId, setScenarioId] = useState(
    () => scenarios.find((s) => s.id === initialId)?.id ?? scenarios[0].id,
  );
  const scenario = scenarios.find((s) => s.id === scenarioId) ?? scenarios[0];
  const [runKey, setRunKey] = useState(0);
  const [mode, setModeState] = useState<EngineMode>("full");
  const [run, setRun] = useState<Run | null>(null);
  const [log, setLog] = useState<LogEntry[]>([]);
  const [sent, setSent] = useState<FormResponse | null>(null);
  const pending = useRef<{ source: Source; call: string } | null>(null);

  // Create and dispose as a pair, so Strict Mode's double mount is harmless.
  useEffect(() => {
    const { schema, initialValues } = scenario;
    const loadRun = mode === "full" ? null : createLoadRun(schema, { network: mode, initialValues });
    const engine = loadRun
      ? (loadRun.engine as unknown as FormEngine)
      : createEngine(schema, {
          telemetry: false,
          initialValues,
          onSubmit: (response) => setSent(response),
        });
    let prev: FormState = engine.getState();
    let ids = 1;
    let batches = 1;
    const unsubscribe = engine.subscribe(() => {
      const next = engine.getState();
      const changes = describeChange(schema, prev, next);
      prev = next;
      if (changes.length === 0) {
        return;
      }
      const by = pending.current;
      const batch = batches++;
      const entries = changes.map(
        (change): LogEntry => ({
          ...change,
          id: ids++,
          batch,
          // Unmarked changes come from the form.
          source: change.byEngine ? "engine" : (by?.source ?? "form"),
          call: by && change.kind === "step" ? by.call : change.call,
        }),
      );
      setLog((log) => append(log, entries.reverse()));
    });
    setRun({ engine, schema, loadRun });
    setLog([startEntry(schema)]);
    setSent(null);
    return () => {
      unsubscribe();
      void engine.clearDraft();
      loadRun?.dispose();
    };
  }, [scenario, runKey, mode]);

  const via = useCallback((source: Source, call: string, act: () => void) => {
    pending.current = { source, call };
    try {
      act();
    } finally {
      pending.current = null;
    }
  }, []);

  const restart = useCallback(() => setRunKey((k) => k + 1), []);
  const setMode = useCallback((next: EngineMode) => setModeState(next), []);
  const select = useCallback((id: string) => {
    setScenarioId(id);
    setRunKey((k) => k + 1);
  }, []);

  return {
    scenario,
    engine: run?.engine ?? null,
    loadRun: run?.loadRun ?? null,
    mode,
    setMode,
    runId: `${scenario.id}:${runKey}:${mode}`,
    log,
    sent,
    via,
    restart,
    select,
  };
}

export type Flow = ReturnType<typeof useFlow>;
