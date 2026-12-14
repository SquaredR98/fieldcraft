'use client';

import { useCallback, useState, type CSSProperties } from 'react';
import type { FormResponse } from '@squaredr/fieldcraft';
import '@squaredr/fieldcraft/react/styles.css';
import { FormBackdrop } from '@/components/shared/FormBackdrop';
import { StageCanvas } from '@/components/shared/StageCanvas';
import { useSiteScheme } from '@/hooks/site/useSiteScheme';
import { seedRows, type ResponseRow } from '@/lib/home/data-flow';
import { playgroundThemes } from '@/lib/playground/theme';
import { delay } from '@/utils/home/delay';
import { toResponseRow } from '@/utils/home/response-row';
import { DatabaseTable } from './DatabaseTable';
import { DataForm } from './DataForm';
import './styles.css';

const TRAVEL_MS = 900;
const RESET_MS = 2400;

export function DataFlow() {
  const [rows, setRows] = useState<ResponseRow[]>(seedRows);
  const [landed, setLanded] = useState<string | null>(null);
  const [flight, setFlight] = useState(0);
  const [run, setRun] = useState(0);
  const scheme = useSiteScheme();
  const theme = playgroundThemes[scheme];
  const accent = { '--fc-preview-accent': theme.colors?.primary } as CSSProperties;

  const send = useCallback(async (response: FormResponse) => {
    setFlight((f) => f + 1);
    await delay(TRAVEL_MS);
    const row = toResponseRow(response, `r${Date.now()}`);
    setRows((r) => [...r, row].slice(-4));
    setLanded(row.id);
    setTimeout(() => setRun((n) => n + 1), RESET_MS);
  }, []);

  return (
    <StageCanvas className="fc-dataflow" style={accent} data-arrive>
      <FormBackdrop className="fc-dataflow__form" theme={theme} flavour="aurora">
        <DataForm key={run} theme={theme} onSubmit={send} />
      </FormBackdrop>
      <div className="fc-dataflow__route" aria-hidden="true">
        <span className="fc-dataflow__skip">FieldCraft</span>
        <span className="fc-dataflow__line">
          {flight > 0 && <i key={flight} />}
        </span>
      </div>
      <DatabaseTable rows={rows} landed={landed} />
    </StageCanvas>
  );
}
