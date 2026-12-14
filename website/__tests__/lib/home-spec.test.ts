import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { specFigures } from '../../lib/home/spec';

// The homepage's numbers are counted from the package source (workspace
// Rule 1). If one drifts, this fails, as the section's caption promises.

const pkg = join(process.cwd(), '..', 'packages');
const read = (path: string) => readFileSync(join(pkg, path), 'utf8');
const figure = (label: string) => Number(specFigures.find((f) => f.label === label)!.value);

function between(text: string, start: string, end: string) {
  const from = text.indexOf(start);
  return text.slice(from, text.indexOf(end, from));
}

describe('the homepage figures match the source', () => {
  it('input field types: registry entries minus the display-only ones', () => {
    const registry = between(read('react/src/registry/default-registry.ts'), 'defaultRegistry', '};');
    const entries = registry.match(/^\s+["a-z_-]+:/gm)!.length;
    const structural = between(read('fieldcraft/src/engine/state-manager.ts'), 'function isStructuralField', '}');
    const display = structural.match(/"[a-z_-]+"/g)!.length;
    expect(entries - display).toBe(figure('Input field types'));
  });

  it('layouts: the keys of the layouts object (LayoutName is keyof it)', () => {
    const presets = between(read('react/src/layouts/layout.ts'), 'export const layouts = {', '\n} as const');
    expect(presets.match(/^ {2}["a-z-]+: \{/gm)!.length).toBe(figure('Layouts'));
  });

  it('condition operators', () => {
    const union = between(read('fieldcraft/src/types/conditions.ts'), 'export type ConditionOperator =', ';');
    expect(union.match(/\|/g)!.length).toBe(figure('Condition operators'));
  });

  it('validation rules', () => {
    const rules = between(read('fieldcraft/src/schema/schema-validator.ts'), 'const validationRule', ']);');
    expect(rules.match(/z\.literal/g)!.length).toBe(figure('Validation rules'));
  });

  it('address formats', () => {
    const data = read('fieldcraft/src/data/address-formats.ts');
    expect(data).toContain(`Address formats for ${figure('Address formats')} countries`);
  });

  it('engine dependencies', () => {
    const deps = JSON.parse(read('fieldcraft/package.json')).dependencies;
    expect(Object.keys(deps)).toEqual(['zod']);
    expect(Object.keys(deps).length).toBe(figure('Engine dependency (zod)'));
  });
});
