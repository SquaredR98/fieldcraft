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
      <SectionHead title="Use ours. Swap any part." accent="Or draw it all yourself.">
        One engine underneath. Take as much of the drawing as you want.
      </SectionHead>
      <div className="fc-home-control__body">
        <ControlShowcase code={code} />
      </div>
    </section>
  );
}
