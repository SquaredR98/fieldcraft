import Link from 'next/link';
import { CopyInstall } from '@/components/shared/CopyInstall';
import { HeroShowcase } from '@/components/home/HeroShowcase';
import './styles.css';

export function Hero() {
  return (
    <section id="top" className="fc-home-hero">
      <div className="fc-v2-grid" aria-hidden="true" />
      <div className="fc-home-hero__grid fc-v2-container">
        <div className="fc-home-hero__copy">
          <Link className="fc-home-hero__release" href="/blog/fieldcraft-2-0">
            <strong>2.0</strong>
            One package, eight layouts
            <span className="fc-v2-link__arrow">&rarr;</span>
          </Link>
          <h1>
            One schema.
            <br />
            <span>Eight layouts.</span>
          </h1>
          <p>
            Write the form once, as a typed schema. Present it however the moment needs: one
            question at a time on a phone, a guided application, a dense back-office screen. In your
            React app, in your brand.
          </p>
          <div className="fc-home-hero__actions">
            <Link href="/playground" className="fc-v2-cta">
              Open the playground <span className="fc-v2-cta__arrow">&rarr;</span>
            </Link>
            <Link href="/docs" className="fc-v2-btn">
              Read the docs
            </Link>
          </div>
          <CopyInstall command="npm i @squaredr/fieldcraft" />
        </div>
        <HeroShowcase />
      </div>
    </section>
  );
}
