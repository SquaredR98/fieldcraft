import { describe, it, expect } from "vitest";
import { allScenarios } from "../src";

// The Lab lists exactly these. Whether each one passes is checked where the
// engine lives: packages/fieldcraft/__tests__/scenarios.test.ts runs every
// scenario on the 2.0 engines. Core 1.x is frozen and lacks 2.0 behaviour.

describe("scenario registry", () => {
  it("is not empty", () => {
    expect(allScenarios.length).toBeGreaterThan(0);
  });

  it("has unique ids, since the Lab addresses scenarios by id in the URL", () => {
    const ids = allScenarios.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("uses URL-safe ids", () => {
    for (const s of allScenarios) {
      expect(s.id).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    }
  });
});
