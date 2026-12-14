'use client';

import { useState, type CSSProperties, type ReactNode } from 'react';
import '@squaredr/fieldcraft/react/styles.css';
import { DeviceFrame } from '@/components/playground/DeviceFrame';
import { StageCanvas } from '@/components/shared/StageCanvas';
import { useResettingEngine } from '@/hooks/home/useResettingEngine';
import { useSiteScheme } from '@/hooks/site/useSiteScheme';
import {
  controlLevels,
  controlPrefill,
  controlSchema,
  frameMessages,
  type ControlLevel,
} from '@/lib/home/control-levels';
import { heroTheme } from '@/lib/home/hero-themes';
import { playgroundThemes } from '@/lib/playground/theme';
import { BrandButtons, BrandHeader } from './BrandSlots';
import { ChatForm } from './ChatForm';
import './styles.css';

const FRAME_PROPS = {
  slots: { Header: BrandHeader, Navigation: BrandButtons },
  messages: frameMessages,
};

type Props = {
  /** Each level's code, highlighted on the server. */
  code: Record<ControlLevel['id'], ReactNode>;
};

export function ControlShowcase({ code }: Props) {
  const [levelId, setLevelId] = useState<ControlLevel['id']>('dropin');
  const [showCode, setShowCode] = useState(false);
  const { engine, run } = useResettingEngine(controlSchema, controlPrefill, 3000);
  const scheme = useSiteScheme();

  const level = controlLevels.find((l) => l.id === levelId) ?? controlLevels[0];
  const theme = level.id === 'frame' ? heroTheme('studio', scheme) : playgroundThemes[scheme];
  const screen = { '--pg-bg': theme.colors?.background } as CSSProperties;

  return (
    <StageCanvas className="fc-control">
      <div className="fc-control__stage" style={screen} data-level={level.id}>
        <DeviceFrame
          engine={engine}
          runId={`${level.id}-${run}`}
          theme={theme}
          stage={{ device: 'desktop', layout: level.layout }}
          rendererProps={level.id === 'frame' ? FRAME_PROPS : undefined}
        >
          {level.id === 'own' ? <ChatForm key={run} engine={engine} /> : undefined}
        </DeviceFrame>
      </div>

      {showCode && (
        <div className="fc-control__code" id="fc-control-code">
          <span className="fc-control__tag">{level.tag}</span>
          {code[level.id]}
        </div>
      )}

      <div className="fc-control__controls">
        <div className="fc-control__seg" role="group" aria-label="Level of control">
          {controlLevels.map((l) => (
            <button key={l.id} type="button" aria-pressed={l.id === level.id} onClick={() => setLevelId(l.id)}>
              {l.name}
            </button>
          ))}
        </div>
        <button
          type="button"
          className="fc-control__toggle"
          aria-expanded={showCode}
          aria-controls="fc-control-code"
          onClick={() => setShowCode((s) => !s)}
        >
          {showCode ? 'Hide code' : 'Show code'}
        </button>
      </div>
    </StageCanvas>
  );
}
