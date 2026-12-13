'use client';

import Link from 'next/link';
import { versionHref, type DocsVersions } from '@/utils/docs/version-href';

export type { DocsVersions };

interface DocsVersionSwitchProps {
  versions: DocsVersions;
  pathname: string;
  inV1: boolean;
}

export function DocsVersionSwitch({ versions, pathname, inV1 }: DocsVersionSwitchProps) {
  const other = versionHref(pathname, inV1, versions);
  const options = [
    { label: '2.0', active: !inV1, href: inV1 ? other : pathname },
    { label: '1.x', active: inV1, href: inV1 ? pathname : other },
  ];

  return (
    <nav className="fc-docs-version" aria-label="Docs version">
      {options.map((o) => (
        <Link
          key={o.label}
          href={o.href}
          className={`fc-docs-version__link${o.active ? ' fc-docs-version__link--active' : ''}`}
          aria-current={o.active ? 'true' : undefined}
        >
          {o.label}
        </Link>
      ))}
    </nav>
  );
}
