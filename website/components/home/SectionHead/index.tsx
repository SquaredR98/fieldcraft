import type { ReactNode } from 'react';
import './styles.css';

type Props = {
  /** The plain half of the heading. */
  title: string;
  /** The half in teal, after it. */
  accent: string;
  children?: ReactNode;
};

/** A centred section heading, as every full-width homepage section has it. */
export function SectionHead({ title, accent, children }: Props) {
  return (
    <div className="fc-section-head">
      <h2>
        {title}
        <span> {accent}</span>
      </h2>
      {children && <p>{children}</p>}
    </div>
  );
}
