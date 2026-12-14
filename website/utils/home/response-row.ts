import type { FormResponse } from '@squaredr/fieldcraft';
import type { ResponseRow } from '@/lib/home/data-flow';

/** A response that has just arrived, as a row of the responses table. */
export function toResponseRow(response: FormResponse, id: string): ResponseRow {
  const v = response.values;
  return {
    id,
    name: String(v.name ?? ''),
    email: String(v.email ?? ''),
    plan: String(v.plan ?? ''),
    at: 'just now',
  };
}
