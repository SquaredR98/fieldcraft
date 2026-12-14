import Link from 'next/link';
import './styles.css';

/** Atop a post whose code is 1.x, once 2.0 is out: what changed and where to go. */
export function VersionNote() {
  return (
    <aside className="fc-version-note" aria-label="About this post's version">
      <p>
        <strong>Written for FieldCraft 1.x.</strong> The ideas hold; the package names and some APIs
        changed in 2.0.
      </p>
      <p className="fc-version-note__links">
        <Link href="/blog/fieldcraft-2-0">What&rsquo;s new in 2.0</Link>
        <Link href="/docs/migrating-from-1x">Migration guide</Link>
        <Link href="/docs/v1">1.x docs</Link>
      </p>
    </aside>
  );
}
