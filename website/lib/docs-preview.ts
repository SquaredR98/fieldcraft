/**
 * Development-only pages (the /playground): 404 in a production build, so a
 * deploy never publishes them before they are ready (workspace Rule 9). The
 * docs' own switch is lib/docs-versions.ts.
 */
export const docsPreviewEnabled = process.env.NODE_ENV !== 'production';
