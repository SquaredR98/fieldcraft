import { describe, expect, it } from 'vitest';
import { createEngine } from '@squaredr/fieldcraft';
import { formEngineExample } from '../../lib/form-engine-example';

// /form-engine calls this "a complete, working form": it must load in the
// engine as printed (workspace Rule 9), and its one condition must work.

describe('the /form-engine example schema', () => {
  it('loads in the engine as printed', () => {
    expect(() => createEngine(JSON.parse(formEngineExample), { telemetry: false })).not.toThrow();
  });

  it('shows "Tell us more" only when the budget is large', () => {
    const engine = createEngine(JSON.parse(formEngineExample), { telemetry: false });
    const visible = () => engine.getVisibleQuestions().map((v) => v.question.id);

    expect(visible()).not.toContain('details');
    engine.setValue('budget', 'large');
    expect(visible()).toContain('details');
  });
});
