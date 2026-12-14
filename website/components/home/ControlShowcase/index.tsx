'use client';

import { useState, type CSSProperties, type ReactNode } from 'react';
import '@squaredr/fieldcraft/react/styles.css';
import { DeviceFrame } from '@/components/playground/DeviceFrame';
import { FormBackdrop } from '@/components/shared/FormBackdrop';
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
  /** The section heading, at the top of the left column. */
  head: ReactNode;
};

export function ControlShowcase({ code, head }: Props) {
  const [levelId, setLevelId] = useState<ControlLevel['id']>('dropin');
  const [showCode, setShowCode] = useState(false);
  const { engine, run } = useResettingEngine(controlSchema, controlPrefill, 3000);
  const scheme = useSiteScheme();

  const level = controlLevels.find((l) => l.id === levelId) ?? controlLevels[0];
  const theme = level.id === 'frame' ? heroTheme('studio', scheme) : playgroundThemes[scheme];
  const accent = { '--fc-preview-accent': theme.colors?.primary } as CSSProperties;

  return (
    <div className="fc-control" style={accent}>
      <div className="fc-control__side">
        {head}
        <div className="fc-control__levels" role="group" aria-label="Level of control">
          {controlLevels.map((l) => (
            <button
              key={l.id}
              type="button"
              aria-pressed={l.id === level.id}
              onClick={() => setLevelId(l.id)}
              data-arrive
            >
              <span className="fc-control__level-name">{l.name}</span>
              <span className="fc-control__level-summary">{l.summary}</span>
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

      <StageCanvas className="fc-control__canvas" data-arrive>
        <FormBackdrop
          className="fc-control__stage"
          theme={theme}
          flavour="blueprint"
          card={level.id === 'dropin'}
          data-level={level.id}
        >
          <DeviceFrame
            engine={engine}
            runId={`${level.id}-${run}`}
            theme={theme}
            stage={{ device: 'desktop', layout: level.layout }}
            rendererProps={level.id === 'frame' ? FRAME_PROPS : undefined}
          >
            {level.id === 'own' ? <ChatForm key={run} engine={engine} /> : undefined}
          </DeviceFrame>
        </FormBackdrop>

        {showCode && (
          <div className="fc-control__code" id="fc-control-code">
            <span className="fc-control__tag">{level.tag}</span>
            {code[level.id]}
          </div>
        )}
      </StageCanvas>
    </div>
  );
}
