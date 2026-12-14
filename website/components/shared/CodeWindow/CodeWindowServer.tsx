import { codeToHast } from 'shiki';
import { toJsxRuntime } from 'hast-util-to-jsx-runtime';
import { Fragment, jsx, jsxs } from 'react/jsx-runtime';
import { CodeWindow } from '.';
import { SHIKI_THEMES, type CodeLang } from '@/utils/code/highlight';

type Props = { code: string; lang: CodeLang; title?: string; fill?: boolean };

/** A code window highlighted on the server. */
export async function CodeWindowServer({ code, lang, title, fill }: Props) {
  const hast = await codeToHast(code, { lang, themes: SHIKI_THEMES });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const rendered = toJsxRuntime(hast, { Fragment, jsx: jsx as any, jsxs: jsxs as any });
  return (
    <CodeWindow code={code} lang={lang} title={title} fill={fill}>
      {rendered}
    </CodeWindow>
  );
}
