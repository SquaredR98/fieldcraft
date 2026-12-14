'use client';

import type { RefObject } from 'react';
import type { FormEngineTheme } from '@squaredr/fieldcraft';
import { DeviceFrame } from '@/components/playground/DeviceFrame';
import { useHeroEngine, type HeroMemory } from '@/hooks/home/useHeroEngine';
import type { BoxSize } from '@/hooks/playground/useBoxSize';
import type { HeroWorld } from '@/lib/home/hero-showcase';
import type { Device } from '@/lib/playground/stage';

// A real-size phone as tall as the canvas, with a phone's proportions.
const PHONE = {
  phone: ({ height }: BoxSize) => ({
    width: Math.round(Math.min(390, Math.max(320, height * 0.52))),
    height,
  }),
};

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
      sizes={PHONE}
      scaleToFit={false}
    />
  );
}
