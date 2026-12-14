import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTemplateById, getAllTemplateIds } from '@/lib/templates';
import { TemplateDetailView } from '@/components/templates/TemplateDetailView';
import type { TemplateDressing } from '@/components/templates/TemplateLive';
import { allTemplates } from '@squaredr/fieldcraft/templates';
import { bentoCards } from '@/lib/home/bento';
import { featuredCards } from '@/lib/templates-featured';
import { v2Live } from '@/lib/v2-release';

/** As it is dressed on the homepage or /templates (a drawer or a page is shown on desktop), else a plain card. */
function dressingFor(id: string): TemplateDressing {
  const card = [...featuredCards, ...bentoCards].find((c) => c.templateId === id);
  if (!card) return { layout: 'card', brand: null, device: 'desktop' };
  return { layout: card.layout, brand: card.brand, device: card.device === 'phone' ? 'phone' : 'desktop' };
}

interface PageProps {
  params: Promise<{ id: string }>;
}

export async function generateStaticParams() {
  return getAllTemplateIds().map((id) => ({ id }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const template = getTemplateById(id);
  if (!template) return { title: 'Template Not Found — FieldCraft' };

  return {
    title: `${template.meta.name} — FieldCraft Templates`,
    description: template.meta.description,
    alternates: {
      canonical: `https://fieldcraft.squaredr.tech/templates/${id}`,
    },
    openGraph: {
      title: `${template.meta.name} — free JSON form schema`,
      description: template.meta.description,
      type: 'article',
    },
  };
}

export default async function TemplateDetailPage({ params }: PageProps) {
  const { id } = await params;
  const template = getTemplateById(id);

  if (!template) {
    notFound();
  }

  const liveTemplate = v2Live ? allTemplates.find((t) => t.meta.id === id) : undefined;
  const live = liveTemplate ? { template: liveTemplate, dressing: dressingFor(id) } : undefined;

  return <TemplateDetailView template={template} live={live} />;
}
