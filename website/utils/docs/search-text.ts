export type TextPart = { text: string; mark: boolean };

/**
 * A search result's text, which the search API returns with <mark> around
 * the match and some Markdown, as plain parts to render. Nothing in it is
 * treated as HTML: any other markup stays text.
 */
export function highlightParts(content: string): TextPart[] {
  const plain = content.replace(/\*\*|__|`/g, "");
  const parts: TextPart[] = [];
  for (const [i, piece] of plain.split(/<mark>|<\/mark>/).entries()) {
    if (piece) parts.push({ text: piece, mark: i % 2 === 1 });
  }
  return parts;
}
