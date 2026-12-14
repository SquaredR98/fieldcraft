import { ControlShowcase } from '@/components/home/ControlShowcase';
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
      <div className="fc-home-control__head">
        <h2>
          Use ours. Swap any part.
          <span> Or draw it all yourself.</span>
        </h2>
        <p>One engine underneath. Take as much of the drawing as you want.</p>
      </div>
      <div className="fc-home-control__body">
        <ControlShowcase code={code} />
      </div>
    </section>
  );
}
