import type { ContentPack } from '@squaredr/fieldcraft';

/** The part of a compiled content pack that holds the given ids. */
export function packFor(content: ContentPack, ids: string[]): ContentPack {
  const want = new Set(ids);
  const only = <T,>(map: Record<string, T>) =>
    Object.fromEntries(Object.entries(map).filter(([id]) => want.has(id)));
  return { ...content, sections: only(content.sections), items: only(content.items) };
}
