import { sourceV1 } from '@/lib/source';
import { notFound } from 'next/navigation';
import { DocsPageView } from '@/components/docs/DocsPageView';
import { docsNavV1, getBreadcrumb, getDocPagination } from '@/components/docs/docs-nav';
import { DOCS_V1_BASE } from '@/lib/docs-versions';
import { v2Live } from '@/lib/v2-release';

// The 1.x docs, served here only once 2.0 is at /docs. Until then /docs is
// 1.x itself and this route is 404, so the same pages never exist twice.

const nav = docsNavV1(DOCS_V1_BASE);

export default async function Page(props: { params: Promise<{ slug?: string[] }> }) {
  if (!v2Live) notFound();
  const params = await props.params;
  const page = sourceV1.getPage(params.slug);
  if (!page) notFound();

  const { prev, next } = getDocPagination(
    page.url,
    nav.flatMap((s) => s.items),
  );
  const githubPath = params.slug?.length ? `${params.slug.join('/')}.md` : 'index.md';

  return (
    <DocsPageView
      page={page}
      breadcrumb={getBreadcrumb(page.url, nav)}
      prev={prev}
      next={next}
      githubPath={githubPath}
      archived
      linkBase={DOCS_V1_BASE}
    />
  );
}

export function generateStaticParams() {
  return v2Live ? sourceV1.generateParams() : [];
}

export async function generateMetadata(props: { params: Promise<{ slug?: string[] }> }) {
  const params = await props.params;
  const page = v2Live ? sourceV1.getPage(params.slug) : undefined;
  if (!page) return {};

  return {
    title: `${page.data.title} (1.x)`,
    description: page.data.description,
    // Search engines send readers to the 2.0 pages; 1.x readers arrive by the switch.
    robots: { index: false, follow: true },
  };
}
