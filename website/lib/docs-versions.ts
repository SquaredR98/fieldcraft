/**
 * Whether /docs serves 2.0, with 1.x kept at /docs/v1.
 *
 * Off in production until 2.0 is on npm (workspace Rule 9): /docs is 1.x and
 * /docs/v1 does not exist. On in development, and in a build run with
 * FC_DOCS_V2=1, to check the switch before it ships.
 *
 * Publish day: replace the expression with `true`.
 */
export const docsV2Live = process.env.NODE_ENV !== 'production' || process.env.FC_DOCS_V2 === '1';

/** Where the 1.x docs live once 2.0 is at /docs. */
export const DOCS_V1_BASE = '/docs/v1';
