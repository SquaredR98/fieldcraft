/**
 * Whether the site presents 2.0: the 2.0 docs at /docs (1.x at /docs/v1)
 * and the 2.0 homepage.
 *
 * Off in production until 2.0 is on npm (workspace Rule 9). On in
 * development, and in a build run with FC_V2=1.
 *
 * Publish day: replace the expression with `true`.
 */
export const v2Live = process.env.NODE_ENV !== 'production' || process.env.FC_V2 === '1';
