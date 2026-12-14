import type { ReactNode } from 'react';
import './styles.css';

/** The teal drafting stage that live previews sit on; follows the site's light and dark mode. */
export function StageCanvas({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={className ? `fc-stage-canvas ${className}` : 'fc-stage-canvas'}>{children}</div>;
}
