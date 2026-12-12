import { describe, it, expect } from 'vitest';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { allDocPagesV2 } from '../../components/docs/docs-nav-v2';
import { docsPreviewEnabled } from '../../lib/docs-preview';

// The /docs-v2 sidebar is written by hand (like the published one), so it
// must list every page in content/docs-v2, and only pages that exist.

const DIR = join(process.cwd(), 'content/docs-v2');
const files = readdirSync(DIR, { recursive: true, encoding: 'utf8' })
  .filter((f) => f.endsWith('.md'))
  // Windows paths use backslashes.
  .map((f) => f.split('\\').join('/').replace(/\.md$/, ''))
  .map((f) => (f === 'index' ? '/docs-v2' : `/docs-v2/${f}`));
const listed = allDocPagesV2.map((p) => p.href);

describe('the 2.0 docs preview', () => {
  it('lists every page in its sidebar', () => {
    expect(files.filter((f) => !listed.includes(f))).toEqual([]);
  });

  it('lists only pages that exist', () => {
    expect(listed.filter((href) => !files.includes(href))).toEqual([]);
  });

  it('is enabled outside production only', () => {
    expect(docsPreviewEnabled).toBe(process.env.NODE_ENV !== 'production');
  });
});
