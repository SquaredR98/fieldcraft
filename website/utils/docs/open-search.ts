/** The event that opens the docs search from anywhere on the page. */
export const OPEN_DOCS_SEARCH = "fc:open-docs-search";

export function openDocsSearch(): void {
  window.dispatchEvent(new Event(OPEN_DOCS_SEARCH));
}
