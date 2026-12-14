'use client';

import { useRef, useState, type CSSProperties } from 'react';
import { useNarrowScreen } from '@/hooks/home/useNarrowScreen';
import type { HeroMemory } from '@/hooks/home/useHeroEngine';
import { useSiteScheme } from '@/hooks/site/useSiteScheme';
import { HERO_START_SECTION, heroPrefill, heroWorlds } from '@/lib/home/hero-showcase';
import { heroTheme } from '@/lib/home/hero-themes';
import type { Device } from '@/lib/playground/stage';
import { FormBackdrop } from '@/components/shared/FormBackdrop';
import { StageCanvas } from '@/components/shared/StageCanvas';
import { HeroPreview } from './HeroPreview';
import '@squaredr/fieldcraft/react/styles.css';
import './styles.css';

const DEVICES: { id: Device; label: string }[] = [
  { id: 'desktop', label: 'Desktop' },
  { id: 'phone', label: 'Phone' },
];

export function HeroShowcase() {
  const [index, setIndex] = useState(0);
  const [chosen, setChosen] = useState<Device | null>(null);
  const memory = useRef<HeroMemory>({ values: heroPrefill, sectionId: HERO_START_SECTION });
  const scheme = useSiteScheme();
  const narrow = useNarrowScreen();

  const world = heroWorlds[index];
  const device = narrow ? 'phone' : (chosen ?? world.device);
  const theme = heroTheme(world.brand, scheme);
  const accent = { '--fc-preview-accent': theme.colors?.primary } as CSSProperties;

  return (
    <StageCanvas className="fc-hero-stage" style={accent}>
      <FormBackdrop className="fc-hero-stage__stage" theme={theme} flavour="rings">
        <HeroPreview
          key={world.layout}
          world={world}
          memory={memory}
          theme={theme}
          device={device}
        />
      </FormBackdrop>
      <div className="fc-hero-stage__controls">
        <div className="fc-hero-stage__seg" role="group" aria-label="Variation">
          {heroWorlds.map((w, i) => (
            <button
              key={w.layout}
              type="button"
              aria-pressed={i === index}
              onClick={() => {
                setIndex(i);
                setChosen(null);
              }}
            >
              {w.name}
            </button>
          ))}
        </div>
        {!narrow && (
          <div className="fc-hero-stage__seg" role="group" aria-label="Device">
            {DEVICES.map((d) => (
              <button
                key={d.id}
                type="button"
                aria-pressed={device === d.id}
                onClick={() => setChosen(d.id)}
              >
                {d.label}
              </button>
            ))}
          </div>
        )}
      </div>

    </StageCanvas>
  );
}
