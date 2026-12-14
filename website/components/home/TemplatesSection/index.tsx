import Link from 'next/link';
import { SectionHead } from '@/components/home/SectionHead';
import { TemplateBento } from '@/components/shared/TemplateBento';
import { bentoCards } from '@/lib/home/bento';
import { allTemplates } from '@squaredr/fieldcraft/templates';
import { templateCount } from '@/lib/home/featured-templates';
import './styles.css';

export function TemplatesSection() {
  const entries = bentoCards.flatMap((card) => {
    const template = allTemplates.find((t) => t.meta.id === card.templateId);
    return template ? [{ card, template }] : [];
  });

  return (
    <section className="fc-home-templates fc-ground-surface">
      <SectionHead title="Start from a template." accent={`${templateCount} of them, all MIT.`}>
        Each one running below, dressed in its own theme and layout.{' '}
        <Link href="/templates">Browse all {templateCount} &rarr;</Link>
      </SectionHead>
      <div className="fc-v2-container">
        <TemplateBento entries={entries} />
      </div>
    </section>
  );
}
