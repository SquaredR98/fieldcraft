import { afterEach, describe, expect, it, vi } from "vitest";
import { createEngine } from "../src/engine/create-engine";
import type { FormEngineSchema } from "../src/types/schema";

const schema = (field: string) =>
  ({
    id: "s",
    version: "1.0.0",
    title: "S",
    submitAction: { type: "callback" },
    settings: { displayMode: "stepped" },
    sections: [
      {
        id: "order",
        title: "Order",
        questions: [
          {
            id: "buyer",
            type: "single_select",
            label: "Buyer",
            options: [
              { value: "self", label: "Myself" },
              { value: "business", label: "My business" },
            ],
          },
        ],
      },
      {
        id: "company",
        title: "Company",
        showIf: { field, operator: "eq", value: "business" },
        questions: [{ id: "company", type: "short_text", label: "Company" }],
      },
    ],
  }) as unknown as FormEngineSchema;

afterEach(() => vi.restoreAllMocks());

describe("conditions on unanswered fields", () => {
  it("do not warn: an unanswered question is not an unknown one", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const engine = createEngine(schema("buyer"), { telemetry: false });
    engine.setValue("buyer", "self");
    engine.setValue("buyer", "business");
    const unknown = warn.mock.calls.filter(([m]) => String(m).includes("unknown field"));
    expect(unknown).toEqual([]);
    expect(engine.getState().visibleSectionIds).toContain("company");
  });

  it("a truly unknown field is still rejected when the engine is created", () => {
    expect(() => createEngine(schema("buyr"), { telemetry: false })).toThrow(/unknown field/);
  });
});
