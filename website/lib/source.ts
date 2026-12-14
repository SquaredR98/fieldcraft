import { defineDocs } from 'fumadocs-mdx/macro';
import { loader } from 'fumadocs-core/source';
import { DOCS_V1_BASE } from './docs-versions';
import { v2Live } from './v2-release';

const docsV1 = defineDocs({
  dir: 'content/docs',
});

// STATUS.md tracks the rewrite; it is not a docs page.
const docsV2 = defineDocs({
  dir: 'content/docs-v2',
  docs: { files: ['**/*.{md,mdx}', '!STATUS.md'] },
});

/** The docs at /docs: 2.0 once it is live, 1.x until then. */
export const source = loader({
  baseUrl: '/docs',
  source: (v2Live ? docsV2 : docsV1).toFumadocsSource(),
});

/** The 1.x docs at /docs/v1, served only once 2.0 is live. */
export const sourceV1 = loader({
  baseUrl: DOCS_V1_BASE,
  source: docsV1.toFumadocsSource(),
});
