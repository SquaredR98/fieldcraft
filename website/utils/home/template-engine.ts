import { createEngine, type FormEngine } from '@squaredr/fieldcraft';
import type { Template } from '@squaredr/fieldcraft/templates';

/** A template as a demo: no drafts left behind on the visitor's browser. */
export function templateEngine(template: Template): FormEngine {
  const schema = {
    ...template.schema,
    settings: { ...template.schema.settings, allowDraftSave: false },
  };
  return createEngine(schema, { onSubmit: async () => {} });
}
