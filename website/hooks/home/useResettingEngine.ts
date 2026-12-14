'use client';

import { useMemo, useState } from 'react';
import { createEngine, type FormEngine, type FormEngineSchema } from '@squaredr/fieldcraft';

/** One engine for a demo, replaced by a fresh one a moment after each submit. */
export function useResettingEngine(
  schema: FormEngineSchema,
  initialValues: Record<string, unknown>,
  resetMs: number,
): { engine: FormEngine; run: number } {
  const [run, setRun] = useState(0);
  const engine = useMemo(
    () =>
      createEngine(schema, {
        initialValues,
        onSubmit: async () => {
          setTimeout(() => setRun((n) => n + 1), resetMs);
        },
      }),
    // A new run is what asks for a new engine.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [run, schema, initialValues, resetMs],
  );
  return { engine, run };
}
