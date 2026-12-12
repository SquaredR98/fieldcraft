"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import type { FormEngine } from "@squaredr/fieldcraft";
import { useStepUrl, type StepUrlOptions } from "@squaredr/fieldcraft/react";

// An in-memory "URL" for useStepUrl: the playground's own URL holds the scenario.
export function useMemoryUrl(engine: FormEngine) {
  const [address, setAddress] = useState<string | null>(null);
  const current = useRef<string | null>(null);
  const listeners = useRef(new Set<() => void>());

  const options = useMemo<StepUrlOptions>(
    () => ({
      read: () => current.current,
      write: (stepId) => {
        current.current = stepId;
        setAddress(stepId);
      },
      subscribe: (onChange) => {
        listeners.current.add(onChange);
        return () => listeners.current.delete(onChange);
      },
    }),
    [],
  );
  useStepUrl(engine, options);

  const openLink = useCallback((link: string): boolean => {
    current.current = link;
    listeners.current.forEach((onChange) => onChange());
    setAddress(current.current);
    return current.current === link;
  }, []);

  return { address, openLink };
}
