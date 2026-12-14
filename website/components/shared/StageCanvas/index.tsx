import type { HTMLAttributes } from 'react';
import './styles.css';

/** The teal drafting stage that live previews sit on; follows the site's light and dark mode. */
export function StageCanvas({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div {...rest} className={className ? `fc-stage-canvas ${className}` : 'fc-stage-canvas'} />;
}
