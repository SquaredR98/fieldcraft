import Link from 'next/link';
import { SectionHead } from '@/components/home/SectionHead';
import { CopyInstall } from '@/components/shared/CopyInstall';
import { StageCanvas } from '@/components/shared/StageCanvas';
import './styles.css';

export type LatestRelease = { packageLabel: string; version: string; date: string };

const ISSUES = 'https://github.com/SquaredR98/fieldcraft/issues';

/** Where it stands (from the changelog), then the closing call to action. */
export function StatusSection({ release }: { release: LatestRelease }) {
  return (
    <section id="status" className="fc-home-status fc-ground-surface2">
      <SectionHead title="Where it stands." accent="Stated plainly.">
        The release figure comes from the changelog, not from this page.
      </SectionHead>
      <div className="fc-v2-container">
        <div className="fc-status2__strip">
          <div className="fc-status2__cell fc-status2__cell--lead" data-arrive>
            <span className="fc-status2__label">Latest release</span>
            <p className="fc-status2__version">
              {release.packageLabel} <b>{release.version}</b>
            </p>
            <p>Published {release.date}. Every change is in the changelog.</p>
            <div className="fc-status2__links">
              <Link href="/blog/fieldcraft-2-0" className="fc-status2__link">
                What&rsquo;s new in 2.0 <span className="fc-v2-link__arrow">&rarr;</span>
              </Link>
              <Link href="/changelog" className="fc-status2__link">
                Changelog <span className="fc-v2-link__arrow">&rarr;</span>
              </Link>
            </div>
            <p className="fc-status2__from">
              Coming from 1.x? <Link href="/docs/migrating-from-1x">Migration guide</Link> &middot;{' '}
              <Link href="/docs/v1">1.x docs</Link>
            </p>
          </div>
          <div className="fc-status2__cell" data-arrive>
            <span className="fc-status2__label">Help it along</span>
            <p>Use it and say what broke. A bug report with the schema attached is the most useful thing.</p>
            <a href={ISSUES} target="_blank" rel="noopener noreferrer" className="fc-status2__link">
              Open an issue <span className="fc-v2-link__arrow">&rarr;</span>
            </a>
          </div>
        </div>

        <StageCanvas className="fc-status2__close" data-arrive>
          <h2>
            Write the schema once. <span>Ship the form today.</span>
          </h2>
          <div className="fc-status2__actions">
            <Link href="/playground" className="fc-v2-cta">
              Open the playground <span className="fc-v2-cta__arrow">&rarr;</span>
            </Link>
            <Link href="/docs" className="fc-v2-btn">
              Read the docs
            </Link>
          </div>
          <CopyInstall command="npm i @squaredr/fieldcraft" />
        </StageCanvas>
      </div>
    </section>
  );
}
