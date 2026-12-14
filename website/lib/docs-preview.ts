/**
 * Development-only pages (the /playground): 404 in a production build, so a
 * deploy never publishes them before they are ready (workspace Rule 9). The
 * 2.0 switch for the docs and homepage is lib/v2-release.ts.
 */
export const docsPreviewEnabled = process.env.NODE_ENV !== 'production';
