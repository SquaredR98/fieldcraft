import { defineDocs } from 'fumadocs-mdx/macro';
import { loader } from 'fumadocs-core/source';

const docs = defineDocs({
  dir: 'content/docs',
});

export const source = loader({
  baseUrl: '/docs',
  source: docs.toFumadocsSource(),
});

// The 2.0 docs, shown only by the development preview at /docs-v2 (the route
// is 404 in production; see lib/docs-preview.ts). At release, content/docs-v2
// becomes the source above.
const docsV2 = defineDocs({
  dir: 'content/docs-v2',
});

export const sourceV2 = loader({
  baseUrl: '/docs-v2',
  source: docsV2.toFumadocsSource(),
});
