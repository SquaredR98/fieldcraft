'use client';

import Link from 'next/link';
import { CellBody, type ShowcaseTemplate } from './CellBody';
import './styles.css';

export type { ShowcaseTemplate };

type Props<T extends ShowcaseTemplate> = {
  templates: T[];
  /** Open a template in place; without it each cell links to its page. */
  onOpen?: (template: T) => void;
  /** Each cell takes its own colour on hover. */
  accented?: boolean;
};

/** Templates as one strip of shared-border cells. */
export function TemplateStrip<T extends ShowcaseTemplate>({ templates, onOpen, accented }: Props<T>) {
  return (
    <div className={accented ? 'fc-showcase__strip fc-showcase__strip--accented' : 'fc-showcase__strip'}>
      {templates.map((t) =>
        onOpen ? (
          <button
            key={t.meta.id}
            type="button"
            className="fc-showcase__cell"
            aria-haspopup="dialog"
            onClick={() => onOpen(t)}
          >
            <CellBody template={t} />
          </button>
        ) : (
          <Link key={t.meta.id} href={`/templates/${t.meta.id}`} className="fc-showcase__cell">
            <CellBody template={t} />
          </Link>
        ),
      )}
    </div>
  );
}
