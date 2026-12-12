import { describe, it, expect } from "vitest";
import { validateSchema } from "@squaredr/fieldcraft";
import { layouts } from "@squaredr/fieldcraft/react";
import { LAYOUTS } from "./catalog";

describe("the layouts catalog", () => {
  it("marks as built exactly the layouts the renderer ships", () => {
    // "Built" means the live renderer draws it. A planned layout must never
    // be presented as working, nor a shipped one as planned.
    const built = LAYOUTS.filter((l) => l.status === "built").map((l) => l.id);
    expect(built.sort()).toEqual(Object.keys(layouts).sort());
  });

  it("gives every layout at least two use cases, with unique ids", () => {
    for (const layout of LAYOUTS) {
      expect(layout.useCases.length, layout.id).toBeGreaterThanOrEqual(2);
      const ids = layout.useCases.map((u) => u.id);
      expect(new Set(ids).size, layout.id).toBe(ids.length);
    }
    const layoutIds = LAYOUTS.map((l) => l.id);
    expect(new Set(layoutIds).size).toBe(layoutIds.length);
  });

  it.each(LAYOUTS.flatMap((l) => l.useCases.map((u) => [`${l.id}/${u.id}`, u] as const)))(
    "%s is a valid schema",
    (_, useCase) => {
      expect(() => validateSchema(useCase.schema)).not.toThrow();
    },
  );
});
