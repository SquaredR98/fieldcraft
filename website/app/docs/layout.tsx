import type { ReactNode } from 'react';
import { DocsShell } from '@/components/docs/DocsShell';
import { docsNavV1 } from '@/components/docs/docs-nav';
import { docsNavV2 } from '@/components/docs/docs-nav-v2';
import { DOCS_V1_BASE } from '@/lib/docs-versions';
import { v2Live } from '@/lib/v2-release';
import '@/components/docs/docs.css';

export default function Layout({ children }: { children: ReactNode }) {
  const v1 = v2Live ? { nav: docsNavV1(DOCS_V1_BASE), base: DOCS_V1_BASE } : null;
  return (
    <DocsShell nav={v2Live ? docsNavV2() : docsNavV1()} v1={v1}>
      {children}
    </DocsShell>
  );
}
