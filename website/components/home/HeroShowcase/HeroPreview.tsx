'use client';

import type { RefObject } from 'react';
import type { FormEngineTheme } from '@squaredr/fieldcraft';
import { DeviceFrame } from '@/components/playground/DeviceFrame';
import { useHeroEngine, type HeroMemory } from '@/hooks/home/useHeroEngine';
import type { HeroWorld } from '@/lib/home/hero-showcase';
import type { Device } from '@/lib/playground/stage';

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
    />
  );
}
