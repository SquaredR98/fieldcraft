import { describe, it, expect } from "vitest";
import {
  validateSchema,
  FormEngineSchemaError,
  MAX_SCHEMA_VALUES,
} from "../src/schema/schema-validator";

// zod 3 builds an issue for every failing array item with no cap
// (GHSA-mrhx-c7xc-m3w5). An oversized schema is refused before zod sees it.

const base = { id: "s", version: "1.0.0", title: "S", submitAction: { type: "callback" } };

describe("schema size guard", () => {
  it("refuses a schema with more values than the limit, before zod runs", () => {
    const options = Array.from({ length: MAX_SCHEMA_VALUES + 1 }, () => 1);
    const schema = {
      ...base,
      sections: [
        { id: "a", title: "A", questions: [{ id: "q", type: "single_select", label: "Q", options }] },
      ],
    };
    let error: unknown;
    try {
      validateSchema(schema);
    } catch (caught) {
      error = caught;
    }
    expect(error).toBeInstanceOf(FormEngineSchemaError);
    const issues = (error as FormEngineSchemaError).issues;
    expect(issues).toHaveLength(1);
    expect(issues[0]?.message).toMatch(/too large/);
  });

  it("accepts a real large form (1,000 questions)", () => {
    const questions = Array.from({ length: 1000 }, (_, i) => ({
      id: `q${i}`,
      type: "single_select",
      label: `Question ${i}`,
      required: true,
      options: [
        { label: "Yes", value: "yes" },
        { label: "No", value: "no" },
      ],
    }));
    expect(() => validateSchema({ ...base, sections: [{ id: "a", title: "A", questions }] })).not.toThrow();
  });

  it("does not loop on an object that refers to itself", () => {
    const looped: Record<string, unknown> = { ...base, sections: [] };
    looped.self = looped;
    expect(() => validateSchema(looped)).toThrow(FormEngineSchemaError);
  });
});
