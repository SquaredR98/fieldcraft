import { DataFlow } from '@/components/home/DataFlow';
import './styles.css';

export function DataSection() {
  return (
    <section className="fc-home-data fc-ground-surface">
      <div className="fc-home-data__grid fc-v2-container">
        <DataFlow />
        <div className="fc-home-data__copy">
          <h2>
            Your forms. Your database.
            <span> Nobody in the middle.</span>
          </h2>
          <p>
            Answers go from the respondent&rsquo;s browser to your own endpoint or database. They
            never pass through us.
          </p>
        </div>
      </div>
    </section>
  );
}
