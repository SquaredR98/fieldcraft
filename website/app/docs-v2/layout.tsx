import type { ReactNode } from 'react';
import { notFound } from 'next/navigation';
import { DocsShell } from '@/components/docs/DocsShell';
import { docsNavV2 } from '@/components/docs/docs-nav-v2';
import { docsPreviewEnabled } from '@/lib/docs-preview';
import '@/components/docs/docs.css';

export const metadata = { robots: { index: false, follow: false } };

export default function Layout({ children }: { children: ReactNode }) {
  if (!docsPreviewEnabled) notFound();
  return <DocsShell nav={docsNavV2}>{children}</DocsShell>;
}
