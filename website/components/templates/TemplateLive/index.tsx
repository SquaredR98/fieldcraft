'use client';

import { useMemo, useRef, useState, type CSSProperties } from 'react';
import type { LayoutName } from '@squaredr/fieldcraft/react';
import '@squaredr/fieldcraft/react/styles.css';
import type { Template } from '@squaredr/fieldcraft/templates';
import { CodeWindowClient } from '@/components/shared/CodeWindow/CodeWindowClient';
import { FormBackdrop } from '@/components/shared/FormBackdrop';
import { StageCanvas } from '@/components/shared/StageCanvas';
import { useNarrowScreen } from '@/hooks/home/useNarrowScreen';
import { useSiteScheme } from '@/hooks/site/useSiteScheme';
import type { TemplateMemory } from '@/hooks/templates/useTemplateEngine';
import { heroTheme, type HeroBrand } from '@/lib/home/hero-themes';
import { playgroundThemes } from '@/lib/playground/theme';
import type { Device } from '@/lib/playground/stage';
import { templateSnippet } from '@/utils/templates/template-snippet';
import { TemplatePreview } from './TemplatePreview';
import './styles.css';

/** How the template opens: as it is dressed on the homepage or /templates, else a plain card. */
export type TemplateDressing = { layout: LayoutName; brand: HeroBrand | null; device: Device };

const LAYOUTS: LayoutName[] = ['card', 'spread', 'focus', 'app-shell', 'stepper', 'split', 'embed', 'dialog'];
const DEVICES: { id: Device; label: string }[] = [
  { id: 'desktop', label: 'Desktop' },
  { id: 'phone', label: 'Phone' },
];
const INSTALL = 'npm install @squaredr/fieldcraft react react-dom radix-ui dompurify';

/** The template live in a mockup, any of the eight layouts, beside the code that renders it. */
export function TemplateLive({ template, dressing }: { template: Template; dressing: TemplateDressing }) {
  const [layout, setLayout] = useState(dressing.layout);
  const [chosen, setChosen] = useState<Device>(dressing.device);
  const [pane, setPane] = useState<'mockup' | 'code'>('mockup');
  const [tab, setTab] = useState<'use' | 'schema'>('use');
  const [run, setRun] = useState(0);
  const memory = useRef<TemplateMemory>({ values: {}, sectionId: '' });
  const scheme = useSiteScheme();
  const narrow = useNarrowScreen();

  const device = narrow ? 'phone' : chosen;
  const theme = dressing.brand ? heroTheme(dressing.brand, scheme) : playgroundThemes[scheme];
  const accent = { '--fc-preview-accent': theme.colors?.primary } as CSSProperties;
  const schemaJson = useMemo(() => JSON.stringify(template.schema, null, 2), [template]);

  const restart = () => {
    memory.current = { values: {}, sectionId: '' };
    setRun((n) => n + 1);
  };

  return (
    <div className="fc-tpl-live" style={accent} data-pane={pane}>
      <div className="fc-tpl-live__switch" role="group" aria-label="Show">
        <button type="button" aria-pressed={pane === 'mockup'} onClick={() => setPane('mockup')}>
          Mockup
        </button>
        <button type="button" aria-pressed={pane === 'code'} onClick={() => setPane('code')}>
          Code
        </button>
      </div>

      <div className="fc-tpl-live__mockup">
        <StageCanvas className="fc-tpl-live__stage">
          <FormBackdrop className="fc-tpl-live__screen" theme={theme}>
            <TemplatePreview
              key={`${layout}-${run}`}
              schema={template.schema}
              layout={layout}
              device={device}
              theme={theme}
              memory={memory}
              onRestart={restart}
            />
          </FormBackdrop>
          <div className="fc-tpl-live__controls">
            <div className="fc-tpl-live__seg fc-tpl-live__layouts" role="group" aria-label="Layout">
              {LAYOUTS.map((name) => (
                <button key={name} type="button" aria-pressed={name === layout} onClick={() => setLayout(name)}>
                  {name}
                </button>
              ))}
            </div>
            {!narrow && (
              <div className="fc-tpl-live__seg" role="group" aria-label="Device">
                {DEVICES.map((d) => (
                  <button key={d.id} type="button" aria-pressed={device === d.id} onClick={() => setChosen(d.id)}>
                    {d.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </StageCanvas>
      </div>

      <div className="fc-tpl-live__code">
        <div className="fc-tpl-live__tabs" role="group" aria-label="Code">
          <button type="button" aria-pressed={tab === 'use'} onClick={() => setTab('use')}>
            Use it
          </button>
          <button type="button" aria-pressed={tab === 'schema'} onClick={() => setTab('schema')}>
            Schema
          </button>
        </div>
        <div className="fc-tpl-live__scroll">
          {tab === 'use' ? (
            <>
              <CodeWindowClient code={INSTALL} lang="bash" />
              <CodeWindowClient code={templateSnippet(template.meta.id, layout)} lang="tsx" fill />
            </>
          ) : (
            <CodeWindowClient code={schemaJson} lang="json" fill />
          )}
        </div>
      </div>
    </div>
  );
}
