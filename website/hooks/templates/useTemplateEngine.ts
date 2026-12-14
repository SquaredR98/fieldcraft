'use client';

import { useEffect, useState, type RefObject } from 'react';
import { createEngine, type FormEngine, type FormEngineSchema, type FormResponse } from '@squaredr/fieldcraft';
import type { LayoutName } from '@squaredr/fieldcraft/react';
import { advanceTo } from '@/utils/home/hero-world';
import { modeForLayout } from '@/utils/templates/template-snippet';

export type TemplateMemory = { values: Record<string, unknown>; sectionId: string };

/**
 * One engine per layout (each layout has its display mode), starting from the
 * answers and the step the visitor left. Mount it under `key={layout}`.
 */
export function useTemplateEngine(
  schema: FormEngineSchema,
  layout: LayoutName,
  memory: RefObject<TemplateMemory>,
  onSubmit: (response: FormResponse) => void,
): FormEngine {
  const [engine] = useState(() => {
    const displayMode = modeForLayout(layout);
    const created = createEngine(
      { ...schema, settings: { ...schema.settings, displayMode, allowDraftSave: false } },
      { initialValues: memory.current.values, onSubmit: async (response) => onSubmit(response) },
    );
    if (memory.current.sectionId) advanceTo(created, memory.current.sectionId, displayMode);
    return created;
  });

  useEffect(
    () =>
      engine.subscribe((state) => {
        memory.current = { values: state.values, sectionId: state.currentSectionId };
      }),
    [engine, memory],
  );

  return engine;
}
