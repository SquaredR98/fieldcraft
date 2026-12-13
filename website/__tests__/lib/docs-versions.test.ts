import { describe, it, expect } from 'vitest';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { allDocPagesV2 } from '../../components/docs/docs-nav-v2';
import { docsNavV1 } from '../../components/docs/docs-nav';
import { docsV2Live } from '../../lib/docs-versions';
import { docsPreviewEnabled } from '../../lib/docs-preview';

// The sidebars are written by hand, so they must list only pages that exist,
// and the 2.0 one every page (Pro pages wait for their release recheck).

function hrefs(dir: string, base: string): string[] {
  return readdirSync(join(process.cwd(), dir), { recursive: true, encoding: 'utf8' })
    .filter((f) => /\.mdx?$/.test(f))
    .map((f) => f.split('\\').join('/').replace(/\.mdx?$/, ''))
    .map((f) => (f === 'index' ? base : `${base}/${f}`));
}

const v2Files = hrefs('content/docs-v2', '/docs').filter(
  (f) => f !== '/docs/STATUS' && !f.startsWith('/docs/pro/'),
);
const v2Listed = allDocPagesV2.map((p) => p.href);

describe('the 2.0 docs sidebar', () => {
  it('lists every page', () => {
    expect(v2Files.filter((f) => !v2Listed.includes(f))).toEqual([]);
  });

  it('lists only pages that exist', () => {
    expect(v2Listed.filter((href) => !v2Files.includes(href))).toEqual([]);
  });
});

describe('the 1.x docs sidebar', () => {
  it('lists only pages that exist, at either base', () => {
    for (const base of ['/docs', '/docs/v1']) {
      const files = hrefs('content/docs', base);
      const listed = docsNavV1(base).flatMap((s) => s.items.map((i) => i.href));
      expect(listed.filter((href) => !files.includes(href))).toEqual([]);
    }
  });
});

describe('the switches', () => {
  it('serve 2.0 at /docs and the playground outside production only', () => {
    const dev = process.env.NODE_ENV !== 'production';
    expect(docsV2Live).toBe(dev || process.env.FC_DOCS_V2 === '1');
    expect(docsPreviewEnabled).toBe(dev);
  });
});
