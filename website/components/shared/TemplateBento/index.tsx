'use client';

import { useState, type CSSProperties } from 'react';
import Link from 'next/link';
import type { FormEngine, FormEngineTheme } from '@squaredr/fieldcraft';
import { FormDialog, FormRenderer } from '@squaredr/fieldcraft/react';
import '@squaredr/fieldcraft/react/styles.css';
import type { Template } from '@squaredr/fieldcraft/templates';
import { StageCanvas } from '@/components/shared/StageCanvas';
import { useSiteScheme } from '@/hooks/site/useSiteScheme';
import type { BentoCard } from '@/lib/bento';
import { heroTheme } from '@/lib/home/hero-themes';
import { templateEngine } from '@/utils/templates/template-engine';
import { BentoPreview } from './BentoPreview';
import './styles.css';

export type BentoEntry = { card: BentoCard; template: Template };
type Open = { template: Template; engine: FormEngine; theme: FormEngineTheme };

const BRAND_NAMES = { clinic: 'Clinic', studio: 'Studio', bank: 'Bank', desk: 'Desk' } as const;

type Props = {
  entries: BentoEntry[];
  /** Each card also links to its template's page (the schema to copy). */
  schemaLinks?: boolean;
};

export function TemplateBento({ entries, schemaLinks = false }: Props) {
  const [open, setOpen] = useState<Open | null>(null);
  const scheme = useSiteScheme();

  return (
    <>
      <div className="fc-bento">
        {entries.map(({ card, template }) => {
          const theme = heroTheme(card.brand, scheme);
          const accent = { '--card-accent': theme.colors?.primary } as CSSProperties;
          return (
            <article key={card.templateId} className="fc-bento__card" data-span={card.span} style={accent} data-arrive>
              <StageCanvas className="fc-bento__stage">
                <BentoPreview card={card} template={template} theme={theme} />
              </StageCanvas>
              <footer className="fc-bento__foot">
                <div>
                  <h3>{template.meta.name}</h3>
                  <p>
                    {card.layout} &middot; {BRAND_NAMES[card.brand]} theme &middot; {card.device}
                  </p>
                </div>
                <div className="fc-bento__actions">
                  {schemaLinks && (
                    <Link href={`/templates/${template.meta.id}`} className="fc-bento__schema">
                      Schema
                    </Link>
                  )}
                <button
                  type="button"
                  aria-haspopup="dialog"
                  onClick={() =>
                    setOpen({
                      template,
                      theme,
                      engine: templateEngine(template, { displayMode: card.displayMode, review: card.review }),
                    })
                  }
                >
                  Open live <span aria-hidden="true">&rarr;</span>
                </button>
                </div>
              </footer>
            </article>
          );
        })}
      </div>

      <FormDialog
        open={open !== null}
        onOpenChange={(isOpen) => {
          if (!isOpen) setOpen(null);
        }}
        title={open?.template.meta.name ?? ''}
        description={open?.template.meta.description}
        side="right"
      >
        {open && <FormRenderer engine={open.engine} theme={open.theme} layout="dialog" />}
      </FormDialog>
    </>
  );
}
