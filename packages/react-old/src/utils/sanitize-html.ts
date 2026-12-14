import DOMPurify, { type Config } from "dompurify";

/** Whether DOMPurify can run here: it needs a DOM, so it has no sanitize on a server. */
export const canSanitize = typeof DOMPurify.sanitize === "function";

/**
 * DOMPurify in a browser. On a server it returns `html` unchanged, so call it
 * only on markup that is safe by construction (escaped source, checked links);
 * raw HTML must wait for the browser (see RichTextField).
 */
export function sanitizeHtml(html: string, config: Config): string {
  return canSanitize ? (DOMPurify.sanitize(html, config) as string) : html;
}
