import { SectionHead } from '@/components/home/SectionHead';
import { StageCanvas } from '@/components/shared/StageCanvas';
import { buildOffer, buildPrice } from '@/lib/home/build-enquiry';
import { BuildForm } from './BuildForm';
import './styles.css';

export function BuildSection() {
  return (
    <section id="build" className="fc-home-build fc-ground-surface2">
      <div className="fc-home-build__grid fc-v2-container">
        <div className="fc-home-build__offer">
          <SectionHead title="Need it built?" accent="I'll build it with you." align="start">
            Intake flows, applications, onboarding: designed, built and wired to your own database.
          </SectionHead>
          <ul>
            {buildOffer.map((item) => (
              <li key={item.title} data-arrive>
                <span className="fc-home-build__tick" aria-hidden="true" />
                <div>
                  <h3>{item.title}</h3>
                  <p>{item.body}</p>
                </div>
              </li>
            ))}
          </ul>
          <p className="fc-home-build__price">{buildPrice}</p>
        </div>
        <StageCanvas className="fc-home-build__stage" data-arrive>
          <BuildForm />
        </StageCanvas>
      </div>
    </section>
  );
}
