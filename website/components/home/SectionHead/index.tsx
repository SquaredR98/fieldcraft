import type { ReactNode } from 'react';
import './styles.css';

type Props = {
  /** The plain half of the heading. */
  title: string;
  /** The half in teal, after it. */
  accent: string;
  children?: ReactNode;
  /** Centred over the section (default), or at the start of a column. */
  align?: 'center' | 'start';
};

/** A centred section heading, as every full-width homepage section has it. */
export function SectionHead({ title, accent, children, align = 'center' }: Props) {
  return (
    <div className="fc-section-head" data-align={align} data-arrive>
      <h2>
        {title}
        <span> {accent}</span>
      </h2>
      {children && <p>{children}</p>}
    </div>
  );
}
