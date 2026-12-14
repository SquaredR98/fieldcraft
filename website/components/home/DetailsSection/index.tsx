import type { ReactNode } from 'react';
import { compile } from '@squaredr/fieldcraft';
import { SectionHead } from '@/components/home/SectionHead';
import { loadingSchema } from '@/lib/home/details';
import { AddressDemo } from './AddressDemo';
import { LoadingDemo } from './LoadingDemo';
import { PathDemo } from './PathDemo';
import './styles.css';

function Cell({ title, line, children }: { title: string; line: string; children: ReactNode }) {
  return (
    <div className="fc-details__cell" data-arrive>
      <h3>{title}</h3>
      <p>{line}</p>
      {children}
    </div>
  );
}

export function DetailsSection() {
  const { flow, content } = compile(loadingSchema);
  return (
    <section className="fc-home-details fc-ground-surface2">
      <SectionHead title="The details you'd build yourself." accent="Already done.">
        Each one is part of the renderer, and each is running below.
      </SectionHead>
      <div className="fc-v2-container">
        <div className="fc-details__strip">
          <Cell title="Loading that fits" line="The wait looks like the form it's waiting for.">
            <LoadingDemo flow={flow} content={content} />
          </Cell>
          <Cell title="Addresses by country" line="Labels, fields and lookups follow the country.">
            <AddressDemo />
          </Cell>
          <Cell title="Answers follow the path" line="Change an answer; what no longer applies isn't sent.">
            <PathDemo />
          </Cell>
        </div>
      </div>
    </section>
  );
}
