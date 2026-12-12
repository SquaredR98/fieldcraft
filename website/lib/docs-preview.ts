/**
 * The /docs-v2 preview of the unpublished 2.0 docs exists in development
 * only: in a production build its routes are 404 and generate nothing, so a
 * deploy can never publish docs for a package that is not released
 * (workspace Rule 9).
 */
export const docsPreviewEnabled = process.env.NODE_ENV !== 'production';

export const DOCS_PREVIEW_NOTICE =
  'Preview of the 2.0 docs. Not published: this page exists only in development.';
