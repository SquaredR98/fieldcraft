'use client';

import { useEffect, useState } from 'react';
import { CodeWindow } from '.';
import { SHIKI_THEMES, getHighlighter, type CodeLang } from '@/utils/code/highlight';

type Props = { code: string; lang: CodeLang; title?: string; fill?: boolean };

/** A code window highlighted in the browser, for code that changes as the visitor picks. */
export function CodeWindowClient({ code, lang, title, fill }: Props) {
  const [html, setHtml] = useState('');

  useEffect(() => {
    let cancelled = false;
    getHighlighter().then((highlighter) => {
      if (!cancelled) setHtml(highlighter.codeToHtml(code, { lang, themes: SHIKI_THEMES }));
    });
    return () => {
      cancelled = true;
    };
  }, [code, lang]);

  return (
    <CodeWindow code={code} lang={lang} title={title} fill={fill}>
      {html ? (
        <div dangerouslySetInnerHTML={{ __html: html }} />
      ) : (
        // Unhighlighted until the highlighter loads, already in lines so nothing shifts.
        <pre>
          <code>
            {code.split('\n').map((line, i) => (
              <span key={i} className="line">
                {line}
              </span>
            ))}
          </code>
        </pre>
      )}
    </CodeWindow>
  );
}
