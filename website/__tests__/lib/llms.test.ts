import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { validateSchema } from "@squaredr/fieldcraft-core";
import {
  DISPLAY_TYPES,
  FIELD_TYPES,
  OPERATORS,
  RULES_EVERY_1X,
  RULES_SINCE_1_14,
  llmsText,
} from "../../lib/llms";

// /llms.txt is followed literally by models, so every list is checked against
// the 1.x sources it describes (workspace Rule 1).
const read = (p: string) => readFileSync(resolve(process.cwd(), "..", p), "utf8");
const quoted = (text: string) => [...text.matchAll(/"([A-Za-z_-]+)"/g)].map((m) => m[1]);
const sorted = (items: readonly string[]) => [...items].sort();

describe("/llms.txt facts", () => {
  it("field types are the registry, split into input and display", () => {
    const src = read("packages/react-old/src/registry/default-registry.ts");
    const body = src.slice(src.indexOf("defaultRegistry"));
    const registry = [...body.matchAll(/^\s+"?([a-z_-]+)"?:\s/gm)].map((m) => m[1]);
    expect(sorted([...FIELD_TYPES, ...DISPLAY_TYPES])).toEqual(sorted(registry));
  });

  it("display types are the ones the engine treats as structural", () => {
    const src = read("packages/core-old/src/engine/validation-runner.ts");
    const fn = src.slice(src.indexOf("function isStructuralField"));
    expect(sorted(DISPLAY_TYPES)).toEqual(sorted(quoted(fn.slice(0, fn.indexOf("}")))));
  });

  it("the rule lists match what core accepts", () => {
    const src = read("packages/core-old/src/schema/schema-validator.ts");
    const union = src.slice(src.indexOf("const validationRule"), src.indexOf("]);", src.indexOf("const validationRule")));
    const runtime = [...union.matchAll(/z\.literal\("([A-Za-z]+)"\)/g)].map((m) => m[1]);
    expect(sorted([...RULES_EVERY_1X, ...RULES_SINCE_1_14])).toEqual(sorted(runtime));
  });

  it("the operators are the ConditionOperator union", () => {
    const src = read("packages/core-old/src/types/conditions.ts");
    const union = src.slice(src.indexOf("export type ConditionOperator ="));
    expect(sorted(OPERATORS)).toEqual(sorted(quoted(union.slice(0, union.indexOf(";")))));
  });

  it("states each count it gives", () => {
    const text = llmsText();
    expect(text).toContain(`Input (${FIELD_TYPES.length})`);
    expect(text).toContain(`Condition operators (${OPERATORS.length})`);
    expect(text).toContain(`These ${RULES_EVERY_1X.length} load in every 1.x version`);
  });

  it("its sample schema passes the engine's own check", () => {
    const json = llmsText().match(/```json\n([\s\S]*?)```/)?.[1] ?? "";
    expect(() => validateSchema(JSON.parse(json))).not.toThrow();
  });
});
