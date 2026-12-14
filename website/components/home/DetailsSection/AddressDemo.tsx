'use client';

import { useState } from 'react';
import { createEngine } from '@squaredr/fieldcraft';
import { ADDRESS_FORMATS, COUNTRIES } from '@squaredr/fieldcraft/data';
import { FormRenderer } from '@squaredr/fieldcraft/react';
import { useSiteScheme } from '@/hooks/site/useSiteScheme';
import { addressSamples, addressSchema } from '@/lib/home/details';
import { detailsLayout } from '@/lib/home/details-layout';
import { playgroundThemes } from '@/lib/playground/theme';
import { PhoneMock } from './PhoneMock';

const DATA = { countries: COUNTRIES, addressFormats: ADDRESS_FORMATS };
const CODES = ['IN', 'US', 'GB'] as const;

export function AddressDemo() {
  const scheme = useSiteScheme();
  const [country, setCountry] = useState<(typeof CODES)[number]>('IN');
  const [engine] = useState(() =>
    createEngine(addressSchema, {
      initialValues: { name: 'Elena', address: addressSamples.IN.value },
    }),
  );

  return (
    <>
      <PhoneMock theme={playgroundThemes[scheme]}>
        <FormRenderer engine={engine} theme={playgroundThemes[scheme]} layout={detailsLayout} data={DATA} />
      </PhoneMock>
      <div className="fc-details__foot">
        <span>252 address formats</span>
        <span className="fc-details__seg" role="group" aria-label="Country">
          {CODES.map((code) => (
            <button
              key={code}
              type="button"
              aria-pressed={country === code}
              onClick={() => {
                setCountry(code);
                engine.setValue('address', addressSamples[code].value);
              }}
            >
              {addressSamples[code].label}
            </button>
          ))}
        </span>
      </div>
    </>
  );
}
