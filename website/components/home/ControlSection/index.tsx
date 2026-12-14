import type { ReactNode } from 'react';
import { ControlShowcase } from '@/components/home/ControlShowcase';
import { SectionHead } from '@/components/home/SectionHead';
import { CodeWindowServer } from '@/components/shared/CodeWindow/CodeWindowServer';
import { controlCode, controlLevels } from '@/lib/home/control-levels';
import './styles.css';

export function ControlSection() {
  const code = Object.fromEntries(
    controlLevels.map((level) => [
      level.id,
      <CodeWindowServer key={level.id} code={controlCode[level.id]} lang="tsx" title={level.tag} />,
    ]),
  ) as Record<(typeof controlLevels)[number]['id'], ReactNode>;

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
