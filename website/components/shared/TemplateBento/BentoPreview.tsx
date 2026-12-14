'use client';

import { useState, type CSSProperties } from 'react';
import type { FormEngineTheme } from '@squaredr/fieldcraft';
import { FormRenderer } from '@squaredr/fieldcraft/react';
import type { Template } from '@squaredr/fieldcraft/templates';
import { DeviceFrame } from '@/components/playground/DeviceFrame';
import type { BentoCard } from '@/lib/bento';
import { templateEngine } from '@/utils/templates/template-engine';

// A preview never takes focus: it sits mid-page and resets itself, and focus would move the page.
const NO_FOCUS = { autoFocus: false };

type Props = { card: BentoCard; template: Template; theme: FormEngineTheme };

// A compact phone (320 x 568), scaled to the card: realistic, and its text stays readable.
const COMPACT_PHONE = { phone: { width: 320, height: 568 } };

const REQUESTS = [
  { title: 'Billing question', status: 'Open' },
  { title: "Can't sign in", status: 'Open' },
  { title: 'Export to CSV', status: 'Closed' },
  { title: 'Plan upgrade', status: 'Closed' },
];

const RELEASES = [
  { version: 'v2.4', note: 'Dark mode for reports' },
  { version: 'v2.3', note: 'Faster CSV export' },
];

/** The template running live, dressed as the card says and opened mid-journey. */
export function BentoPreview({ card, template, theme }: Props) {
  const [engine] = useState(() =>
    templateEngine(template, {
      displayMode: card.displayMode,
      review: card.review,
      initialValues: card.prefill,
      advance: card.advance,
    }),
  );
  const screen = { '--pg-bg': theme.colors?.background } as CSSProperties;

  if (card.device === 'page') {
    return (
      <div className="fc-bento__site" style={screen}>
        <div className="fc-bento__site-faded" aria-hidden="true">
          <b>Changelog</b>
          {RELEASES.map((r) => (
            <div key={r.version} className="fc-bento__site-entry">
              <em>{r.version}</em>
              <span>{r.note}</span>
            </div>
          ))}
        </div>
        <section className="fc-bento__site-embed" aria-label={`${template.meta.name}, embedded in a page`}>
          <h4>Missing something? Ask for it.</h4>
          <FormRenderer engine={engine} theme={theme} layout={card.layout} autoFocus={false} />
        </section>
      </div>
    );
  }

  if (card.device === 'drawer') {
    return (
      <div className="fc-bento__app" style={screen}>
        <div className="fc-bento__app-page" aria-hidden="true">
          <div className="fc-bento__app-bar">
            <b>Help centre</b>
            <span>New request</span>
          </div>
          {REQUESTS.map((r) => (
            <div key={r.title} className="fc-bento__app-row">
              <span>{r.title}</span>
              <em data-open={r.status === 'Open' ? '' : undefined}>{r.status}</em>
            </div>
          ))}
        </div>
        <div className="fc-bento__drawer" role="region" aria-label={`${template.meta.name}, as a drawer`}>
          <FormRenderer engine={engine} theme={theme} layout={card.layout} />
        </div>
      </div>
    );
  }

  return (
    <div className="fc-bento__device" style={screen}>
      <DeviceFrame
        engine={engine}
        runId={card.templateId}
        theme={theme}
        stage={{ device: card.device, layout: card.layout }}
        sizes={COMPACT_PHONE}
        rendererProps={NO_FOCUS}
      />
    </div>
  );
}
