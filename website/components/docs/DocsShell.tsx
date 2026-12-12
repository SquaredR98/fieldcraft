'use client';

import type { ReactNode } from 'react';
import { DocsShellProvider } from './DocsShellContext';
import { DocsTopBar } from './DocsTopBar';
import { DocsSidebar } from './DocsSidebar';
import { DocsMobileNav } from './DocsMobileNav';
import { docsNav } from './docs-nav';
import type { DocNavSection } from './docs-types';

interface DocsShellProps {
  children: ReactNode;
  /** The sidebar. Default: the published docs. */
  nav?: DocNavSection[];
}

export function DocsShell({ children, nav = docsNav }: DocsShellProps) {
  return (
    <DocsShellProvider>
      <div className="fc-docs-frame">
        <div className="fc-docs-shell">
          <DocsTopBar />
          <div className="fc-docs-shell__body">
            <DocsSidebar nav={nav} />
            <DocsMobileNav nav={nav} />
            {children}
          </div>
        </div>
      </div>
    </DocsShellProvider>
  );
}
