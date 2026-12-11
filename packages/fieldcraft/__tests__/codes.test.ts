import { describe, it, expect } from "vitest";
import {
  TYPE_CODES,
  OP_CODES,
  RULE_CODES,
  TYPE_NAMES,
  OP_NAMES,
  RULE_NAMES,
} from "../src/flow/codes";

// Exhaustiveness (every QuestionType / ConditionOperator has a code) is
// enforced by `satisfies` in codes.ts — `pnpm typecheck` fails otherwise.

const tables = [
  ["types", TYPE_CODES, TYPE_NAMES, 44],
  ["operators", OP_CODES, OP_NAMES, 25],
  ["rules", RULE_CODES, RULE_NAMES, 14],
] as const;

describe.each(tables)("%s", (_name, codes, names, count) => {
  const entries = Object.entries(codes as Record<string, string>);

  it(`has ${count} entries`, () => {
    expect(entries).toHaveLength(count);
  });

  it("gives every name a distinct code", () => {
    const values = entries.map(([, code]) => code);
    expect(new Set(values).size).toBe(values.length);
  });

  it("maps every code back to its name", () => {
    for (const [name, code] of entries) {
      expect((names as Record<string, string>)[code]).toBe(name);
    }
    expect(Object.keys(names)).toHaveLength(count);
  });

  it("uses short, plain codes", () => {
    for (const [, code] of entries) {
      expect(code).toMatch(/^\S{1,4}$/);
    }
  });
});
