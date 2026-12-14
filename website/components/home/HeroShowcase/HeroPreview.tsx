'use client';

import type { RefObject } from 'react';
import type { FormEngineTheme } from '@squaredr/fieldcraft';
import { DeviceFrame } from '@/components/playground/DeviceFrame';
import { useHeroEngine, type HeroMemory } from '@/hooks/home/useHeroEngine';
import type { HeroWorld } from '@/lib/home/hero-showcase';
import type { Device } from '@/lib/playground/stage';
import { FILL_PHONE } from '@/utils/home/phone-size';

// A preview never takes focus: it sits mid-page and resets itself, and focus would move the page.
const NO_FOCUS = { autoFocus: false };

type Props = {
  world: HeroWorld;
  memory: RefObject<HeroMemory>;
  theme: FormEngineTheme;
  device: Device;
};

export function HeroPreview({ world, memory, theme, device }: Props) {
  const engine = useHeroEngine(world, memory);
  return (
    <DeviceFrame
      engine={engine}
      runId={world.layout}
      theme={theme}
      stage={{ device, layout: world.layout }}
      sizes={FILL_PHONE}
      scaleToFit={false}
      rendererProps={NO_FOCUS}
    />
  );
}
