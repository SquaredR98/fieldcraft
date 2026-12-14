import { DataFlow } from '@/components/home/DataFlow';
import { SectionHead } from '@/components/home/SectionHead';
import './styles.css';

export function DataSection() {
  return (
    <section className="fc-home-data fc-ground-surface">
      <SectionHead title="Your forms. Your database." accent="Nobody in the middle.">
        Answers go from the respondent&rsquo;s browser to your own endpoint or database. They never
        pass through us.
      </SectionHead>
      <div className="fc-v2-container">
        <DataFlow />
      </div>
    </section>
  );
}
