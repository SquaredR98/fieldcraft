import { source, sourceV1 } from '@/lib/source';
import { notFound, permanentRedirect } from 'next/navigation';
import { DocsPageView } from '@/components/docs/DocsPageView';
import { docsNavV1, getBreadcrumb, getDocPagination } from '@/components/docs/docs-nav';
import { docsNavV2 } from '@/components/docs/docs-nav-v2';
import { DOCS_V1_BASE } from '@/lib/docs-versions';
import { v2Live } from '@/lib/v2-release';

const nav = v2Live ? docsNavV2() : docsNavV1();

export default async function Page(props: { params: Promise<{ slug?: string[] }> }) {
  const params = await props.params;
  const page = source.getPage(params.slug);
  if (!page) {
    // A 1.x page with no 2.0 counterpart (e.g. deprecations) keeps working.
    if (v2Live && sourceV1.getPage(params.slug)) {
      permanentRedirect(`${DOCS_V1_BASE}/${params.slug!.join('/')}`);
    }
    notFound();
  }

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
      contentDir={v2Live ? 'docs-v2' : 'docs'}
    />
  );
}

export async function generateStaticParams() {
  return source.generateParams();
}

export async function generateMetadata(props: { params: Promise<{ slug?: string[] }> }) {
  const params = await props.params;
  const page = source.getPage(params.slug);
  if (!page) return {};

  const path = params.slug?.length ? `/${params.slug.join('/')}` : '';

  return {
    title: page.data.title,
    description: page.data.description,
    alternates: {
      canonical: `https://fieldcraft.squaredr.tech/docs${path}`,
    },
    openGraph: {
      title: `${page.data.title} — FieldCraft docs`,
      description: page.data.description,
      type: 'article',
    },
  };
}
