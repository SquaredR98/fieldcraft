import { describe, it, expect } from "vitest";
import { allTemplates } from "@squaredr/fieldcraft-templates";
import type { FormEngineSchema } from "../src";

// 2.0 keeps the 1.x authoring format. The assignment below is the real check:
// `pnpm typecheck` fails if any 1.x template stops being a valid 2.0 schema.

describe("authoring format", () => {
  it("accepts every 1.x template schema unchanged", () => {
    const schemas: FormEngineSchema[] = allTemplates.map((t) => t.schema);

    expect(schemas).toHaveLength(16);
    for (const s of schemas) {
      expect(s.sections.length).toBeGreaterThan(0);
    }
  });
});
