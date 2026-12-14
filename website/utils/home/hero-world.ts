import type { FormEngine, FormEngineSchema } from '@squaredr/fieldcraft';
import type { HeroWorld } from '@/lib/home/hero-showcase';

/** The shared schema with the only settings a presentation changes. */
export function schemaForWorld(base: FormEngineSchema, world: HeroWorld): FormEngineSchema {
  return {
    ...base,
    settings: { ...base.settings, displayMode: world.displayMode, review: world.review },
  };
}

/** Moves forward until the given section is on screen; stops at anything that blocks. */
export function advanceTo(engine: FormEngine, sectionId: string, displayMode: HeroWorld['displayMode']) {
  if (displayMode === 'classic') return;
  const step = () => (displayMode === 'stepped' ? engine.nextSection() : engine.nextQuestion());
  for (let i = 0; i < 20 && engine.getState().currentSectionId !== sectionId; i++) {
    if (!step()) return;
  }
}

