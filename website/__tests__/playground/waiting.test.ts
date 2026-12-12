import { describe, expect, it } from "vitest";
import type { FormEngineSchema } from "@squaredr/fieldcraft";
import { waitingOnAnswer } from "@/utils/playground/waiting";

const schema = {
  sections: [
    { id: "order", title: "Order", questions: [] },
    {
      id: "company",
      title: "Company",
      showIf: { field: "buyer", operator: "eq", value: "business" },
      questions: [],
    },
    {
      id: "both",
      title: "Both",
      showIf: {
        combine: "AND",
        conditions: [
          { field: "buyer", operator: "eq", value: "business" },
          { field: "size", operator: "gt", value: 10 },
        ],
      },
      questions: [],
    },
  ],
} as unknown as FormEngineSchema;

describe("waitingOnAnswer", () => {
  it("is true while every field the condition reads is unanswered", () => {
    expect(waitingOnAnswer(schema, "company", {})).toBe(true);
    expect(waitingOnAnswer(schema, "company", { buyer: "" })).toBe(true);
  });

  it("is false once an answer rules the step out", () => {
    expect(waitingOnAnswer(schema, "company", { buyer: "self" })).toBe(false);
  });

  it("is false when any field of a group is answered", () => {
    expect(waitingOnAnswer(schema, "both", {})).toBe(true);
    expect(waitingOnAnswer(schema, "both", { size: 3 })).toBe(false);
  });

  it("is false for a step with no condition", () => {
    expect(waitingOnAnswer(schema, "order", {})).toBe(false);
  });
});
