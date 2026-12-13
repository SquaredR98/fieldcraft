/** Hrefs of each version's pages, and where 1.x lives. */
export interface DocsVersions {
  current: { href: string }[];
  v1: { href: string }[];
  v1Base: string;
}

/** The same page in the other version when it exists there, else that version's home. */
export function versionHref(pathname: string, inV1: boolean, versions: DocsVersions): string {
  const { current, v1, v1Base } = versions;
  if (inV1) {
    const target = pathname === v1Base ? '/docs' : pathname.replace(`${v1Base}/`, '/docs/');
    return current.some((p) => p.href === target) ? target : '/docs';
  }
  const target = pathname.replace(/^\/docs/, v1Base);
  return v1.some((p) => p.href === target) ? target : v1Base;
}
