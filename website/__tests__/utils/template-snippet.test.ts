import { describe, expect, it } from 'vitest';
import * as templates from '@squaredr/fieldcraft/templates';
import { modeForLayout, schemaExportName, templateSnippet } from '../../utils/templates/template-snippet';

// The "Use it" code on a template's page must produce what the preview shows:
// the real export name, the layout picked, and the display mode that layout
// needs when it differs from the template's own.

describe('schemaExportName', () => {
  it('names a real export for every template', () => {
    for (const t of templates.allTemplates) {
      const name = schemaExportName(t.meta.id);
      expect(templates).toHaveProperty(name);
      expect((templates as Record<string, unknown>)[name]).toBe(t.schema);
    }
  });
});

describe('modeForLayout', () => {
  it('asks one question at a time in focus, shows every section in spread, steps elsewhere', () => {
    expect(modeForLayout('focus')).toBe('conversational');
    expect(modeForLayout('spread')).toBe('classic');
    for (const layout of ['card', 'app-shell', 'split', 'stepper', 'embed', 'dialog'] as const) {
      expect(modeForLayout(layout)).toBe('stepped');
    }
  });
});

describe('templateSnippet', () => {
  it('imports the template and renders it in the chosen layout', () => {
    const code = templateSnippet('job-application', 'stepper');
    expect(code).toContain("import { jobApplicationSchema } from '@squaredr/fieldcraft/templates'");
    expect(code).toContain('layout="stepper"');
    expect(code).not.toContain('displayMode');
  });

  it('sets the display mode when the layout needs another one', () => {
    const code = templateSnippet('nps-survey', 'focus');
    expect(code).toContain("displayMode: 'conversational'");
    expect(code).toContain('layout="focus"');
  });
});
