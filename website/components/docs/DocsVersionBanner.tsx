import Link from 'next/link';

/** Shown on every 1.x page once 2.0 is at /docs. */
export function DocsVersionBanner() {
  return (
    <p className="fc-docs__notice" role="note">
      These are the docs for FieldCraft 1.x, maintained (security and serious-bug fixes) until 31 December
      2027. 2.0 is the current version:{' '}
      <Link href="/docs">2.0 docs</Link> · <Link href="/docs/migrating-from-1x">Migrating from 1.x</Link>
    </p>
  );
}
