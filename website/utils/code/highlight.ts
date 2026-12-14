export type CodeLang = 'json' | 'tsx' | 'bash' | 'typescript';

/** Light and dark token colours; styles.css switches to --shiki-dark in dark mode. */
export const SHIKI_THEMES = { light: 'vitesse-light', dark: 'vitesse-dark' } as const;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let highlighter: Promise<any> | null = null;

/** One browser highlighter, loaded on first use. */
export function getHighlighter() {
  highlighter ??= import('shiki').then((mod) =>
    mod.createHighlighter({
      themes: Object.values(SHIKI_THEMES),
      langs: ['json', 'tsx', 'bash', 'typescript'],
    }),
  );
  return highlighter;
}
