'use client';

import { useState, type RefObject } from 'react';
import type { FormEngineSchema, FormEngineTheme, FormResponse } from '@squaredr/fieldcraft';
import type { LayoutName } from '@squaredr/fieldcraft/react';
import { DeviceFrame } from '@/components/playground/DeviceFrame';
import { SubmissionResult } from '@/components/shared/SubmissionResult';
import { useTemplateEngine, type TemplateMemory } from '@/hooks/templates/useTemplateEngine';
import type { Device } from '@/lib/playground/stage';
import { FILL_PHONE } from '@/utils/home/phone-size';

// A preview never takes focus: switching layout remounts it, and focus would jump the page.
const NO_FOCUS = { autoFocus: false };

type Props = {
  schema: FormEngineSchema;
  layout: LayoutName;
  device: Device;
  theme: FormEngineTheme;
  memory: RefObject<TemplateMemory>;
  onRestart: () => void;
};

/** The template in the mockup; after Submit, the response it would send. Mount under `key={layout}`. */
export function TemplatePreview({ schema, layout, device, theme, memory, onRestart }: Props) {
  const [response, setResponse] = useState<FormResponse | null>(null);
  const engine = useTemplateEngine(schema, layout, memory, setResponse);

  return (
    <DeviceFrame
      engine={engine}
      runId={layout}
      theme={theme}
      stage={{ device, layout }}
      sizes={FILL_PHONE}
      scaleToFit={false}
      rendererProps={NO_FOCUS}
    >
      {response ? <SubmissionResult data={response} onReset={onRestart} /> : undefined}
    </DeviceFrame>
  );
}
