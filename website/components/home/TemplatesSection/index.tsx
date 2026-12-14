import Link from 'next/link';
import { SectionHead } from '@/components/home/SectionHead';
import { TemplateDrawerStrip } from '@/components/home/TemplateDrawerStrip';
import { featuredTemplates, templateCount } from '@/lib/home/featured-templates';
import './styles.css';

export function TemplatesSection() {
  return (
    <section className="fc-home-templates fc-ground-surface">
      <SectionHead title="Start from a template." accent={`${templateCount} of them, all MIT.`}>
        Open one to try it. Each is a schema you import and change.{' '}
        <Link href="/templates">Browse all {templateCount} &rarr;</Link>
      </SectionHead>
      <div className="fc-home-templates__body">
        <TemplateDrawerStrip templates={featuredTemplates} />
      </div>
    </section>
  );
}
