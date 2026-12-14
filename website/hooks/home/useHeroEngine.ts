'use client';

import { useEffect, useState, type RefObject } from 'react';
import { createEngine, type FormEngine } from '@squaredr/fieldcraft';
import { heroSchema, type HeroWorld } from '@/lib/home/hero-showcase';
import { advanceTo, schemaForWorld } from '@/utils/home/hero-world';

export type HeroMemory = { values: Record<string, unknown>; sectionId: string };

/** One engine per presentation, starting from the answers and step the visitor left. */
export function useHeroEngine(world: HeroWorld, memory: RefObject<HeroMemory>): FormEngine {
  const [engine] = useState(() => {
    const created = createEngine(schemaForWorld(heroSchema, world), {
      initialValues: memory.current.values,
      onSubmit: async () => {},
    });
    advanceTo(created, memory.current.sectionId, world.displayMode);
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
