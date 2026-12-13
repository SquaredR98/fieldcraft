import { createSearchAPI } from 'fumadocs-core/search/server';
import { source, sourceV1 } from '@/lib/source';
import { docsV2Live } from '@/lib/docs-versions';

// Each page carries its version as a tag ('v2' or 'v1'), so a search box
// can filter to the version being read with ?tag=.
function indexes(docs: typeof source, tag: string) {
  return docs.getPages().map((page) => ({
    id: page.url,
    url: page.url,
    title: page.data.title,
    description: page.data.description,
    structuredData: page.data.structuredData,
    tag,
  }));
}

export const { GET } = createSearchAPI('advanced', {
  indexes: docsV2Live
    ? [...indexes(source, 'v2'), ...indexes(sourceV1, 'v1')]
    : indexes(source, 'v1'),
});
