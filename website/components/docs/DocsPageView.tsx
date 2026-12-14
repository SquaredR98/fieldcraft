import { DocsMainContent } from './DocsMainContent';
import { DocsToc } from './DocsToc';
import { DocsMobileTocDropdown } from './DocsMobileTocDropdown';
import { DocsPagination } from './DocsPagination';
import { DocsVersionBanner } from './DocsVersionBanner';
import { mdxComponents } from './mdx-components';
import type { DocNavItem } from './docs-types';

export interface DocsPageViewProps {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  page: any;
  breadcrumb: string | null;
  prev: DocNavItem | null;
  next: DocNavItem | null;
  githubPath: string;
  /** Folder under content/ the page comes from. Default 'docs'. */
  contentDir?: string;
  /** A 1.x page while 2.0 is current: shows the version banner. */
  archived?: boolean;
  /**
   * Rewrites in-page links from /docs/… to this base, so the 1.x pages' links
   * stay inside /docs/v1. The files keep their /docs links.
   */
  linkBase?: string;
}

/**
 * View layer component for documentation pages (Layer 2 in Rule W1).
 * Assembles DocsMainContent, Mobile TOC, MDX Body, Pagination, and Desktop TOC.
 */
export function DocsPageView({
  page,
  breadcrumb,
  prev,
  next,
  githubPath,
  contentDir = 'docs',
  archived = false,
  linkBase,
}: DocsPageViewProps) {
  const MDX = page.data.body;
  const components = linkBase
    ? {
        ...mdxComponents,
        a: ({ href, ...props }: React.ComponentProps<'a'>) => (
          <a {...props} href={href?.replace(/^\/docs(?=\/|$|#)/, linkBase)} />
        ),
      }
    : mdxComponents;

  return (
    <>
      <DocsMainContent>
        <article className="fc-docs__article">
          {breadcrumb && (
            <div className="fc-docs__breadcrumb">{breadcrumb}</div>
          )}
          {archived && <DocsVersionBanner />}
          <h1 className="fc-docs__h1">{page.data.title}</h1>
          <DocsMobileTocDropdown toc={page.data.toc} />
          {page.data.description && (
            <p className="fc-docs__description">{page.data.description}</p>
          )}
          <div className="fc-docs__body">
            <MDX components={components} />
          </div>
          <DocsPagination prev={prev} next={next} />
          <div className="fc-docs__footer-line">
            <span>MIT licensed &middot; fieldcraft.squaredr.tech</span>
            <a
              href={`https://github.com/SquaredR98/fieldcraft/blob/main/website/content/${contentDir}/${githubPath}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              Edit this page on GitHub &rarr;
            </a>
          </div>
        </article>
      </DocsMainContent>
      <DocsToc toc={page.data.toc} />
    </>
  );
}
