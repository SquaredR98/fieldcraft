import type { ReactNode } from 'react';
import { isTerminalCode } from '@/utils/code/code-label';
import { CopyButton } from './CopyButton';
import './styles.css';

type Props = {
  /** The highlighted <pre>. */
  children: ReactNode;
  /** Plain text, for the copy button. */
  code: string;
  /** Shown in the bar when there is no title. */
  lang?: string;
  /** A file name or label for the bar. */
  title?: string;
  isTerminal?: boolean;
};

/**
 * Every code block on the site: a window bar (lights, label, Copy), line
 * numbers, and a `$` prompt for terminal commands. The docs set the pattern.
 */
export function CodeWindow({ children, code, lang, title, isTerminal }: Props) {
  const terminal = isTerminal || isTerminalCode(lang, title, code);
  const label = title || (terminal ? 'bash' : lang);

  return (
    <div className="fc-code-window" data-kind={terminal ? 'terminal' : 'code'}>
      <header className="fc-code-window__bar">
        <div className="fc-code-window__bar-left">
          <span className="fc-code-window__lights" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          {label && <span className="fc-code-window__title">{label}</span>}
        </div>
        <CopyButton code={code} />
      </header>
      <div className="fc-code-window__content">{children}</div>
    </div>
  );
}
