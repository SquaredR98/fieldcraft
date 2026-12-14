/**
 * The site's own analytics events. Each carries only what is listed here,
 * and never anything a visitor typed: the privacy policy (section 3.7)
 * names these events.
 */
export type SiteEvent =
  | { name: "copy_install"; command: string }
  | { name: "copy_code"; label: string }
  | { name: "enquiry_submit"; kind: string }
  | { name: "playground_change"; control: string; value: string };

/**
 * Sends an event to Google Tag Manager's data layer. GTM applies the
 * visitor's consent choice, so nothing reaches Google Analytics without it.
 * Does nothing on the server or where the data layer is missing.
 */
export function track(event: SiteEvent): void {
  if (typeof window === "undefined") return;
  const layer = (window as { dataLayer?: unknown[] }).dataLayer;
  if (!Array.isArray(layer)) return;
  const { name, ...params } = event;
  layer.push({ event: name, ...params });
}
