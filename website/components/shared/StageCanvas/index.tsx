import type { CSSProperties, ReactNode } from 'react';
import './styles.css';

type Props = { className?: string; style?: CSSProperties; children: ReactNode };

/** The teal drafting stage that live previews sit on; follows the site's light and dark mode. */
export function StageCanvas({ className, style, children }: Props) {
  return (
    <div className={className ? `fc-stage-canvas ${className}` : 'fc-stage-canvas'} style={style}>
      {children}
    </div>
  );
}
