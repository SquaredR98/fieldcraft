/**
 * A URL from a schema (or an answer) as a link, a redirect or a media source,
 * or undefined when it could run script. Browsers ignore control characters and
 * whitespace inside a scheme, so those are removed before the scheme is read.
 */
const LINK_SCHEMES = new Set(["http:", "https:", "mailto:", "tel:"]);
const MEDIA_SCHEMES = new Set(["http:", "https:", "blob:"]);

export function safeUrl(url: string | undefined, kind: "link" | "media"): string | undefined {
  if (!url) {
    return undefined;
  }
  const bare = url.replace(/[\u0000- \u007f]/g, "");
  const scheme = /^([a-zA-Z][a-zA-Z0-9+.-]*):/.exec(bare)?.[1]?.toLowerCase();
  if (scheme === undefined) {
    return url; // relative: same origin as the page
  }
  if (kind === "media" && scheme === "data") {
    return /^data:image\//i.test(bare) ? url : undefined;
  }
  return (kind === "link" ? LINK_SCHEMES : MEDIA_SCHEMES).has(`${scheme}:`) ? url : undefined;
}
