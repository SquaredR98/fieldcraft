import { SectionHead } from '@/components/home/SectionHead';
import { scopeLimits } from '@/lib/home/scope';
import './styles.css';

export function ScopeSection() {
  return (
    <section id="scope" className="fc-home-scope fc-ground-surface">
      <SectionHead title="Things you should know" accent="before you rely on it.">
        Better to find these here than three days into a project.
      </SectionHead>
      <div className="fc-v2-container">
        <ol className="fc-scope__strip">
          {scopeLimits.map((limit, i) => (
            <li key={limit.title} className="fc-scope__cell" data-arrive>
              <span className="fc-scope__n" aria-hidden="true">
                {String(i + 1).padStart(2, '0')}
              </span>
              <h3>{limit.title}</h3>
              <p>{limit.body}</p>
            </li>
          ))}
          <li className="fc-scope__cell fc-scope__note" data-arrive>
            <span className="fc-scope__n">{scopeLimits.length} known limits</span>
            <p>
              Every one is on the roadmap or deliberately out of scope. If one blocks you, say so
              and it moves up.
            </p>
            <a href="https://github.com/SquaredR98/fieldcraft/issues" className="fc-scope__link">
              Open an issue <span aria-hidden="true">&rarr;</span>
            </a>
          </li>
        </ol>
      </div>
    </section>
  );
}
