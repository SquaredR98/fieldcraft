import { SpecCounter } from '@/components/shared/SpecCounter';
import { specFigures } from '@/lib/home/spec';
import './styles.css';

export function SpecSection() {
  return (
    <section className="fc-home-spec fc-ground-surface" aria-label="FieldCraft 2.0 in numbers">
      <div className="fc-v2-container">
        <dl className="fc-spec__strip">
          {specFigures.map((f) => (
            <div key={f.label} className="fc-spec__cell" data-arrive>
              <dt>{f.label}</dt>
              <dd>
                <SpecCounter value={f.value} />
              </dd>
            </div>
          ))}
        </dl>
        <p className="fc-spec__note">
          Every number is counted from the source, and a test fails the build if one ever drifts.
        </p>
      </div>
    </section>
  );
}
