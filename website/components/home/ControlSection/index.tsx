import { ControlShowcase } from '@/components/home/ControlShowcase';
import { SectionHead } from '@/components/home/SectionHead';
import { CodeBlock } from '@/components/shared/CodeBlock';
import { controlCode } from '@/lib/home/control-levels';
import './styles.css';

export function ControlSection() {
  const code = {
    dropin: <CodeBlock code={controlCode.dropin} lang="tsx" />,
    frame: <CodeBlock code={controlCode.frame} lang="tsx" />,
    own: <CodeBlock code={controlCode.own} lang="tsx" />,
  };

  return (
    <section className="fc-home-control fc-ground-surface2">
      <div className="fc-v2-container">
        <ControlShowcase
          code={code}
          head={
            <SectionHead title="Use ours. Swap any part." accent="Or draw yourself." align="start">
              One engine underneath. Take as much of the drawing as you want.
            </SectionHead>
          }
        />
      </div>
    </section>
  );
}
