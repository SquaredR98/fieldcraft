'use client';

import type { ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { DocsShellProvider } from './DocsShellContext';
import { DocsTopBar } from './DocsTopBar';
import { DocsSidebar } from './DocsSidebar';
import { DocsMobileNav } from './DocsMobileNav';
import type { DocNavSection } from './docs-types';

interface DocsShellProps {
  children: ReactNode;
  /** The sidebar of the docs at /docs. */
  nav: DocNavSection[];
  /** The 1.x sidebar and its base, once 2.0 is at /docs; null until then. */
  v1?: { nav: DocNavSection[]; base: string } | null;
}

export function DocsShell({ children, nav, v1 = null }: DocsShellProps) {
  const pathname = usePathname() ?? '/docs';
  const inV1 = !!v1 && (pathname === v1.base || pathname.startsWith(`${v1.base}/`));
  const activeNav = inV1 && v1 ? v1.nav : nav;
  const versions = v1
    ? {
        current: nav.flatMap((s) => s.items),
        v1: v1.nav.flatMap((s) => s.items),
        v1Base: v1.base,
      }
    : null;

  return (
    <DocsShellProvider>
      <div className="fc-docs-frame">
        <div className="fc-docs-shell">
          <DocsTopBar pathname={pathname} versions={versions} inV1={inV1} />
          <div className="fc-docs-shell__body">
            <DocsSidebar nav={activeNav} />
            <DocsMobileNav nav={activeNav} />
            {children}
          </div>
        </div>
      </div>
    </DocsShellProvider>
  );
}
