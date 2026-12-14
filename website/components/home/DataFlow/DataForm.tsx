'use client';

import { useState } from 'react';
import { createEngine, type FormEngineTheme, type FormResponse } from '@squaredr/fieldcraft';
import { layouts } from '@squaredr/fieldcraft/react';
import { DeviceFrame } from '@/components/playground/DeviceFrame';
import { dataFlowPrefill, dataFlowSchema } from '@/lib/home/data-flow';
import { FILL_PHONE } from '@/utils/home/phone-size';

const COMPACT = {
  name: 'embed',
  layout: { ...layouts.embed, density: 'compact' as const, choices: 'horizontal' as const },
};

type Props = {
  theme: FormEngineTheme;
  onSubmit: (response: FormResponse) => Promise<void>;
};

export function DataForm({ theme, onSubmit }: Props) {
  const [engine] = useState(() =>
    createEngine(dataFlowSchema, { initialValues: dataFlowPrefill, onSubmit }),
  );
  return (
    <DeviceFrame
      engine={engine}
      runId="data-flow"
      theme={theme}
      stage={{ device: 'phone', layout: 'embed' }}
      override={COMPACT}
      sizes={FILL_PHONE}
      scaleToFit={false}
    />
  );
}
