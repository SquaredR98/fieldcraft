'use client';

import { useState } from 'react';
import type { FormEngine } from '@squaredr/fieldcraft';
import { FormDialog, FormRenderer } from '@squaredr/fieldcraft/react';
import '@squaredr/fieldcraft/react/styles.css';
import type { Template } from '@squaredr/fieldcraft/templates';
import { TemplateStrip } from '@/components/shared/TemplateStrip';
import { useSiteScheme } from '@/hooks/site/useSiteScheme';
import { playgroundThemes } from '@/lib/playground/theme';
import { templateEngine } from '@/utils/home/template-engine';

type Open = { template: Template; engine: FormEngine };

/** The template strip's cells as buttons: each opens its template live in a drawer. */
export function TemplateDrawerStrip({ templates }: { templates: Template[] }) {
  const [open, setOpen] = useState<Open | null>(null);
  const scheme = useSiteScheme();

  return (
    <>
      <TemplateStrip
        templates={templates}
        accented
        onOpen={(t) => setOpen({ template: t, engine: templateEngine(t) })}
      />

      <FormDialog
        open={open !== null}
        onOpenChange={(isOpen) => {
          if (!isOpen) setOpen(null);
        }}
        title={open?.template.meta.name ?? ''}
        description={open?.template.meta.description}
        side="right"
      >
        {open && (
          <FormRenderer engine={open.engine} theme={playgroundThemes[scheme]} layout="dialog" />
        )}
      </FormDialog>
    </>
  );
}
