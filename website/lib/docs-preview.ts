/**
 * Development-only pages (the playground's check pages): 404 in a production
 * build, so a deploy never publishes them. The playground itself, the 2.0 docs
 * and the homepage go live with lib/v2-release.ts.
 */
export const docsPreviewEnabled = process.env.NODE_ENV !== 'production';
