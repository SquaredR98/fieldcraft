'use client';

import { useState } from 'react';
import { createEngine, type FormResponse } from '@squaredr/fieldcraft';
import { FormRenderer, layouts } from '@squaredr/fieldcraft/react';
import '@squaredr/fieldcraft/react/styles.css';
import { useSiteScheme } from '@/hooks/site/useSiteScheme';
import { buildEnquirySchema } from '@/lib/home/build-enquiry';
import { playgroundThemes } from '@/lib/playground/theme';
import { track } from '@/utils/analytics/track';
import { enquiryKind } from '@/utils/analytics/enquiry-kind';

const LAYOUT = { ...layouts.embed, choices: 'horizontal' as const };

async function send(response: FormResponse) {
  const res = await fetch('/api/build-enquiry', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(response),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new Error(body?.error ?? 'Could not send right now.');
  }
  // Only the kind of build: never the name, email or message.
  track({ name: 'enquiry_submit', kind: enquiryKind(response.values.kind) });
}

/** The enquiry form: itself a FieldCraft form, sent to /api/build-enquiry. */
export function BuildForm() {
  const scheme = useSiteScheme();
  const [engine] = useState(() => createEngine(buildEnquirySchema, { onSubmit: send }));
  return (
    <div className="fc-home-build__form">
      <FormRenderer engine={engine} theme={playgroundThemes[scheme]} layout={LAYOUT} />
    </div>
  );
}
