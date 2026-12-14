"use client";

import type { FormEngineSchema } from "@squaredr/fieldcraft";
import { useSchemaSizes } from "@/hooks/playground/useSchemaSizes";
import { shareOf, type Gzip } from "@/utils/playground/sizes";
import "./styles.css";

// No default for gzip: an explicit undefined means "this browser cannot gzip".
type Props = { schema: FormEngineSchema; gzip: Gzip | undefined };

const ROWS = [
  ["schema", "Full schema"],
  ["flow", "Flow map"],
  ["content", "Content"],
  ["firstStep", "First step"],
] as const;

const kb = (bytes: number) => `${(bytes / 1024).toFixed(2)} KB`;

export function SizePanel({ schema, gzip }: Props) {
  const sizes = useSchemaSizes(schema, gzip);

  return (
    <section className="fc-pg-sizes" aria-label="Sizes">
      <h3 className="fc-pg-sizes__title">Payload sizes</h3>
      {!gzip && <p className="fc-pg-sizes__note">gzip unavailable in this browser — raw sizes only</p>}
      {sizes && (
        <table className="fc-pg-sizes__table">
          <thead>
            <tr>
              <th scope="col">Payload</th>
              <th scope="col">Raw</th>
              <th scope="col">Gzipped</th>
              <th scope="col">Share</th>
            </tr>
          </thead>
          <tbody>
            {ROWS.map(([key, label]) => (
              <tr key={key}>
                <th scope="row">{label}</th>
                <td data-testid={`${key}-raw`}>{kb(sizes[key].raw)}</td>
                <td>{sizes[key].gz === undefined ? "—" : kb(sizes[key].gz as number)}</td>
                <td>{shareOf(sizes[key], sizes.schema)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
