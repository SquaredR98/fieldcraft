import type { ResponseRow } from '@/lib/home/data-flow';

type Props = { rows: ResponseRow[]; landed: string | null };

export function DatabaseTable({ rows, landed }: Props) {
  return (
    <figure className="fc-db" aria-label="Your database: the responses table">
      <figcaption className="fc-db__head">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <ellipse cx="12" cy="5.5" rx="7.5" ry="2.8" />
          <path d="M4.5 5.5v13c0 1.5 3.4 2.8 7.5 2.8s7.5-1.3 7.5-2.8v-13M4.5 12c0 1.5 3.4 2.8 7.5 2.8s7.5-1.3 7.5-2.8" />
        </svg>
        your database
        <code>responses</code>
      </figcaption>
      <table>
        <thead>
          <tr>
            <th>name</th>
            <th>email</th>
            <th>plan</th>
            <th>at</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} data-new={r.id === landed ? '' : undefined}>
              <td>{r.name}</td>
              <td>{r.email}</td>
              <td>{r.plan}</td>
              <td>{r.at}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
