import type { ReactNode } from 'react';

const SHELL_LANGS = new Set(['bash', 'sh', 'shell', 'zsh']);
const SHELL_COMMANDS = ['pnpm ', 'npm ', 'yarn ', 'npx ', 'bun ', 'curl ', 'git ', 'docker '];

/** A terminal command: shown with a `$` prompt instead of line numbers. */
export function isTerminalCode(lang?: string, title?: string, code?: string): boolean {
  const l = (lang ?? '').toLowerCase().trim();
  const t = (title ?? '').toLowerCase().trim();
  if (SHELL_LANGS.has(l) || t === 'terminal' || t.endsWith('.sh') || t.includes('bash')) return true;
  const start = (code ?? '').trimStart();
  return SHELL_COMMANDS.some((command) => start.startsWith(command));
}

/** The plain text of highlighted children, for the copy button. */
export function extractText(node: ReactNode): string {
  if (typeof node === 'string') return node;
  if (typeof node === 'number') return String(node);
  if (!node) return '';
  if (Array.isArray(node)) return node.map(extractText).join('');
  if (typeof node === 'object' && 'props' in node) {
    return extractText((node as { props: { children?: ReactNode } }).props.children);
  }
  return '';
}
