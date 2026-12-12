import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import { createEngine, type FormEngineSchema } from "@squaredr/fieldcraft";
import { FormRenderer, layouts, type Layout } from "../../src";

// Choices follow the layout (owner, 2026-12-12): under spread, the options of
// a choice field flow in rows and wrap; card keeps the 1.x vertical list; a
// field's own config.layout always wins.

const opts = [
  { value: "a", label: "A" },
  { value: "b", label: "B" },
];

function draw(layout: "card" | "spread" | Partial<Layout>, config?: Record<string, unknown>) {
  const schema = {
    id: "cf",
    version: "1.0.0",
    title: "CF",
    submitAction: { type: "callback" },
    settings: { displayMode: "classic" },
    sections: [
      {
        id: "s",
        title: "S",
        questions: [
          {
            id: "one",
            type: "single_select",
            label: "One",
            options: opts,
            ...(config && { config: { type: "single_select", ...config } }),
          },
          { id: "many", type: "multi_select", label: "Many", options: opts },
        ],
      },
    ],
  } as unknown as FormEngineSchema;
  const engine = createEngine(schema, { telemetry: false });
  const { container } = render(<FormRenderer engine={engine} layout={layout} />);
  const options = (id: string) =>
    container.querySelector<HTMLElement>(
      `[data-field-id="${id}"] [role="radiogroup"], [data-field-id="${id}"] [role="group"]`,
    )!;
  return options;
}

describe("layout.choices", () => {
  it("card lists options vertically (1.x); spread flows them in rows", () => {
    expect(layouts.card.choices).toBe("vertical");
    expect(layouts.spread.choices).toBe("horizontal");
  });

  it.each(["one", "many"])("%s: vertical under card", (id) => {
    expect(draw("card")(id).className).toContain("flex-col");
  });

  it.each(["one", "many"])("%s: in wrapping rows under spread", (id) => {
    const cls = draw("spread")(id).className;
    expect(cls).toContain("flex-wrap");
    expect(cls).not.toContain("flex-col");
  });

  it("a field's own config.layout wins over the layout", () => {
    expect(draw("spread", { layout: "vertical" })("one").className).toContain("flex-col");
  });
});
