import { createEngine, type FormEngine } from '@squaredr/fieldcraft';
import type { Template } from '@squaredr/fieldcraft/templates';

type Options = {
  displayMode?: 'stepped' | 'conversational' | 'classic';
  review?: boolean;
  initialValues?: Record<string, unknown>;
  /** Steps (questions, in conversational mode) to move forward once created. */
  advance?: number;
};

/** A template as a demo: no drafts left on the visitor's browser, optionally opened mid-journey. */
export function templateEngine(template: Template, options: Options = {}): FormEngine {
  const { displayMode, review, initialValues, advance = 0 } = options;
  const settings = { ...template.schema.settings, allowDraftSave: false };
  if (displayMode) settings.displayMode = displayMode;
  if (review !== undefined) settings.review = review;
  const engine = createEngine({ ...template.schema, settings }, { initialValues, onSubmit: async () => {} });
  const step = () =>
    settings.displayMode === 'conversational' ? engine.nextQuestion() : engine.nextSection();
  for (let i = 0; i < advance; i++) if (!step()) break;
  return engine;
}
