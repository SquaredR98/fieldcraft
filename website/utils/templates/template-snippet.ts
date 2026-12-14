import type { LayoutName } from '@squaredr/fieldcraft/react';

export type DisplayMode = 'stepped' | 'conversational' | 'classic';

/** The display mode a layout is built for: one question at a time, every section at once, or step by step. */
export function modeForLayout(layout: LayoutName): DisplayMode {
  if (layout === 'focus') return 'conversational';
  if (layout === 'spread') return 'classic';
  return 'stepped';
}

/** The template's schema export: `job-application` → `jobApplicationSchema`. */
export function schemaExportName(id: string): string {
  return `${id.replace(/-(\w)/g, (_, c: string) => c.toUpperCase())}Schema`;
}

function componentName(id: string): string {
  const camel = id.replace(/-(\w)/g, (_, c: string) => c.toUpperCase());
  const name = camel.charAt(0).toUpperCase() + camel.slice(1);
  return /^\d/.test(name) ? `Form${name}` : name;
}

/** The code that renders this template as the preview shows it (templates are stepped by default). */
export function templateSnippet(id: string, layout: LayoutName): string {
  const exported = schemaExportName(id);
  const mode = modeForLayout(layout);
  const schema = mode === 'stepped' ? exported : 'schema';
  const modeLines =
    mode === 'stepped'
      ? ''
      : `\nconst schema = {\n  ...${exported},\n  settings: { ...${exported}.settings, displayMode: '${mode}' as const },\n}\n`;

  return `import { ${exported} } from '@squaredr/fieldcraft/templates'
import { Form } from '@squaredr/fieldcraft/react'
import '@squaredr/fieldcraft/react/styles.css'
${modeLines}
export function ${componentName(id)}() {
  return (
    <Form
      schema={${schema}}
      layout="${layout}"
      onSubmit={(response) => console.log(response)}
    />
  )
}`;
}
