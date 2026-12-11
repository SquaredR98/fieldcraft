import { useEffect, useState } from "react";
import type { FormEngineSchema } from "@squaredr/fieldcraft";
import { measureSchema, type Gzip, type Size, type Sizes } from "../sizes";

type Props = {
  schema: FormEngineSchema;
  /** No default on purpose: an explicit undefined means "this browser cannot gzip". */
  gzip: Gzip | undefined;
};

const ROWS = [
  ["schema", "Full schema"],
  ["flow", "Flow map"],
  ["content", "Content"],
  ["firstStep", "First step"],
] as const;

const kb = (bytes: number) => `${(bytes / 1024).toFixed(2)} KB`;

/** Share of the full schema, gzipped where both sides have a gzipped size. */
function share(part: Size, whole: Size): string {
  const useGz = part.gz !== undefined && whole.gz !== undefined;
  const ratio = useGz ? (part.gz as number) / (whole.gz as number) : part.raw / whole.raw;
  return `${Math.round(ratio * 100)}%`;
}

function useSizes(schema: FormEngineSchema, gzip: Gzip | undefined): Sizes | null {
  const [sizes, setSizes] = useState<Sizes | null>(null);
  useEffect(() => {
    let current = true;
    // If compression fails, raw sizes are still worth showing.
    measureSchema(schema, gzip)
      .catch(() => measureSchema(schema, undefined))
      .then((result) => {
        // A slower measurement of the previous scenario must not overwrite this one.
        if (current) {
          setSizes(result);
        }
      });
    return () => {
      current = false;
    };
  }, [schema, gzip]);
  return sizes;
}

export function SizePanel({ schema, gzip }: Props) {
  const sizes = useSizes(schema, gzip);

  return (
    <section className="fc-lab-sizes" aria-label="Sizes">
      <h2 className="fc-lab-panel__title">Payload sizes</h2>
      {!gzip && (
        <p className="fc-lab-sizes__note">gzip unavailable in this browser — raw sizes only</p>
      )}
      {sizes && (
        <table className="fc-lab-sizes__table">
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
                <td>{share(sizes[key], sizes.schema)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
