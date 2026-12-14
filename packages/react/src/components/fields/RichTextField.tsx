import { useEffect, useMemo, useState } from "react";
import { escapeHtml, type RichTextConfig } from "@squaredr/fieldcraft";
import type { FieldProps } from "../../registry/field-registry";
import { safeUrl } from "../../utils/safe-url";
import { canSanitize, sanitizeHtml } from "../../utils/sanitize-html";

/**
 * Markdown to HTML: headings, bold, italic, links and line breaks. The source is
 * HTML-escaped first and backslash escapes (`\<`, `\*`…, how inserted answers
 * arrive) are kept as text, so only this converter makes markup, and a link
 * that could run script keeps only its text. Safe without DOMPurify.
 */
function markdownToHtml(markdown: string): string {
  const literals: string[] = [];
  let html = escapeHtml(
    markdown.replace(/\\([\\`*_[\]()<>~|#])/g, (_m, char: string) => {
      literals.push(char);
      return `\uE000${literals.length - 1}\uE001`;
    }),
  );

  html = html.replace(/^### (.*$)/gim, "<h3>$1</h3>");
  html = html.replace(/^## (.*$)/gim, "<h2>$1</h2>");
  html = html.replace(/^# (.*$)/gim, "<h1>$1</h1>");
  html = html.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>");
  html = html.replace(/__(.*?)__/g, "<strong>$1</strong>");
  html = html.replace(/\*(.*?)\*/g, "<em>$1</em>");
  html = html.replace(/_(.*?)_/g, "<em>$1</em>");
  html = html.replace(/\[(.*?)\]\((.*?)\)/g, (_m, text: string, href: string) =>
    safeUrl(href, "link")
      ? `<a href="${href}" target="_blank" rel="noopener noreferrer">${text}</a>`
      : text,
  );
  html = html.replace(/\n/g, "<br>");
  return html.replace(/\uE000(\d+)\uE001/g, (_m, i: string) => escapeHtml(literals[Number(i)]));
}

const ALLOWED_TAGS = [
  "p", "br", "strong", "em", "u", "h1", "h2", "h3", "h4", "h5", "h6", "ul", "ol", "li", "a",
  "blockquote", "code", "pre", "img", "div", "span", "figure", "figcaption", "table", "thead",
  "tbody", "tr", "th", "td", "hr", "sup", "sub",
];
const ALLOWED_ATTR = ["href", "target", "rel", "src", "alt", "width", "height", "class", "style"];

export function RichTextField({ field, value: _value, error: _error, touched: _touched, disabled: _disabled, readonly: _readonly, onChange: _onChange, onBlur: _onBlur, onFocus: _onFocus, theme }: FieldProps) {
  const config = field.config as RichTextConfig | undefined;

  // Raw HTML can be cleaned only with a DOM: on a server, and in the first
  // browser render that hydrates it, the block is empty; it fills once mounted.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const sanitizedHtml = useMemo(() => {
    if (!config?.content) return "";
    if (config.format === "markdown") {
      return sanitizeHtml(markdownToHtml(config.content), { ALLOWED_TAGS, ALLOWED_ATTR });
    }
    if (!mounted || !canSanitize) return "";
    return sanitizeHtml(config.content, { ALLOWED_TAGS, ALLOWED_ATTR });
  }, [config?.content, config?.format, mounted]);

  if (!config) return null;

  return (
    <div
      className={config.containerClassName}
      style={{
        padding: "1rem 0",
        lineHeight: "1.6",
        fontFamily: theme.typography?.fontFamily ?? "inherit",
        color: theme.colors?.text ?? "inherit",
        ...((config.containerStyle as React.CSSProperties) ?? {}),
      }}
      dangerouslySetInnerHTML={{ __html: sanitizedHtml }}
    />
  );
}
