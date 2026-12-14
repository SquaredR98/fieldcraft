'use client';

import { useCallback, useState } from 'react';
import { track } from '@/utils/analytics/track';
import './styles.css';

const DEFAULT_COMMAND = 'npm i @squaredr/fieldcraft';

export function CopyInstall({ command = DEFAULT_COMMAND }: { command?: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(command);
      track({ name: 'copy_install', command });
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard can be unavailable (insecure context, denied permission).
      // The command is visible and selectable either way.
    }
  }, [command]);

  return (
    <button
      type="button"
      className="fc-copy-install"
      onClick={handleCopy}
      aria-label={`Copy install command: ${command}`}
    >
      <span className="fc-copy-install__prompt" aria-hidden="true">
        $
      </span>
      <span>{command}</span>
      <span
        className={`fc-copy-install__label${
          copied ? ' fc-copy-install__label--copied' : ''
        }`}
        aria-live="polite"
      >
        {copied ? 'Copied' : 'Copy'}
      </span>
    </button>
  );
}
