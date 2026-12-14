'use client';

import type { ReactNode } from 'react';
import type { FormEngineTheme } from '@squaredr/fieldcraft';
import { DeviceFrame } from '@/components/playground/DeviceFrame';
import { FormBackdrop } from '@/components/shared/FormBackdrop';
import { StageCanvas } from '@/components/shared/StageCanvas';

// A real-size phone (never scaled, so its text stays readable), rising from the
// bottom of the stage: the top of the screen shows, the rest is cut away.
const PHONE = { phone: (room: { width: number }) => ({ width: Math.min(320, room.width), height: 600 }) };

/** A demo drawn on a phone screen, over the preview backdrop. */
export function PhoneMock({ theme, children }: { theme: FormEngineTheme; children: ReactNode }) {
  return (
    <StageCanvas className="fc-details__stage">
      <FormBackdrop className="fc-details__phone" theme={theme} flavour="contours" card>
        <DeviceFrame
          engine={null}
          runId="details"
          theme={theme}
          stage={{ device: 'phone', layout: 'card' }}
          sizes={PHONE}
          scaleToFit={false}
        >
          {children}
        </DeviceFrame>
      </FormBackdrop>
    </StageCanvas>
  );
}
