'use client';

import { useState } from 'react';
import type { ContentPack, FlowMap } from '@squaredr/fieldcraft';
import { FormRenderer, useEngine } from '@squaredr/fieldcraft/react';
import { useSiteScheme } from '@/hooks/site/useSiteScheme';
import { detailsLayout } from '@/lib/home/details-layout';
import { playgroundThemes } from '@/lib/playground/theme';
import { PhoneMock } from './PhoneMock';
import { packFor } from '@/utils/home/content-pack';
import { delay } from '@/utils/home/delay';

type Props = { flow: FlowMap; content: ContentPack };

/** A step whose text arrives over a slow connection: the renderer shows its shape meanwhile. */
function SlowForm({ flow, content }: Props) {
  const scheme = useSiteScheme();
  const engine = useEngine(
    { flow },
    {
      loadContent: async (ids) => {
        await delay(1800);
        return packFor(content, ids);
      },
    },
  );
  return <FormRenderer engine={engine} theme={playgroundThemes[scheme]} layout={detailsLayout} />;
}

export function LoadingDemo({ flow, content }: Props) {
  const [run, setRun] = useState(0);
  const scheme = useSiteScheme();
  return (
    <>
      <PhoneMock theme={playgroundThemes[scheme]}>
        <SlowForm key={run} flow={flow} content={content} />
      </PhoneMock>
      <div className="fc-details__foot">
        <span>text loads on demand</span>
        <button type="button" onClick={() => setRun((r) => r + 1)}>
          &#8635; Replay
        </button>
      </div>
    </>
  );
}
