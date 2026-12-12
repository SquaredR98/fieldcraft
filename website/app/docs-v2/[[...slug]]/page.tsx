import { notFound } from 'next/navigation';
import { sourceV2 } from '@/lib/source';
import { DocsPageView } from '@/components/docs/DocsPageView';
import { allDocPagesV2 } from '@/components/docs/docs-nav-v2';
import { getDocPagination } from '@/components/docs/docs-nav';
import { DOCS_PREVIEW_NOTICE, docsPreviewEnabled } from '@/lib/docs-preview';

export default async function Page(props: { params: Promise<{ slug?: string[] }> }) {
  if (!docsPreviewEnabled) notFound();
  const params = await props.params;
  const page = sourceV2.getPage(params.slug);
  if (!page) notFound();

  const { prev, next } = getDocPagination(page.url, allDocPagesV2);
  const githubPath = params.slug?.length ? `${params.slug.join('/')}.md` : 'index.md';

  return (
    <DocsPageView
      page={page}
      breadcrumb="2.0 preview"
      prev={prev}
      next={next}
      githubPath={githubPath}
      contentDir="docs-v2"
      notice={DOCS_PREVIEW_NOTICE}
      linkBase="/docs-v2"
    />
  );
}

export function generateStaticParams() {
  return docsPreviewEnabled ? sourceV2.generateParams() : [];
}

export const metadata = { robots: { index: false, follow: false } };
