'use client';

import { useState } from 'react';
import { createEngine } from '@squaredr/fieldcraft';
import { FormRenderer, useEngineState } from '@squaredr/fieldcraft/react';
import { useSiteScheme } from '@/hooks/site/useSiteScheme';
import { pathPrefill, pathSchema } from '@/lib/home/details';
import { detailsLayout } from '@/lib/home/details-layout';
import { playgroundThemes } from '@/lib/playground/theme';
import { PhoneMock } from './PhoneMock';
import { pathCounts } from '@/utils/home/path-counts';

export function PathDemo() {
  const scheme = useSiteScheme();
  const [engine] = useState(() => createEngine(pathSchema, { initialValues: pathPrefill }));
  const counts = useEngineState(engine, (s) => {
    const c = pathCounts(s.values, s.activeValues);
    return `${c.sent}|${c.kept}`;
  });
  const [sent, kept] = counts.split('|');
  const business = useEngineState(engine, (s) => s.values.account_type === 'business');

  return (
    <>
      <PhoneMock theme={playgroundThemes[scheme]}>
        <FormRenderer engine={engine} theme={playgroundThemes[scheme]} layout={detailsLayout} />
      </PhoneMock>
      <div className="fc-details__foot">
        <span aria-live="polite">
          sent <b>{sent}</b> &middot; kept aside <b>{kept}</b>
        </span>
        <button
          type="button"
          onClick={() => engine.setValue('account_type', business ? 'personal' : 'business')}
        >
          Switch it
        </button>
      </div>
    </>
  );
}
