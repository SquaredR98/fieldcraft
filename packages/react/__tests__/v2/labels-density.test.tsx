import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { render, screen } from "@testing-library/react";
import { createEngine, type FormEngineSchema } from "@squaredr/fieldcraft";
import { FormRenderer, layouts, type Layout } from "../../src";

// L2.3 — labels beside fields, and compact density, for dense data entry.

const schema = {
  id: "ld",
  version: "1.0.0",
  title: "LD",
  submitAction: { type: "callback" },
  settings: { displayMode: "classic" },
  sections: [
    {
      id: "s",
      title: "S",
      questions: [
        { id: "name", type: "short_text", label: "Name", helpText: "As on your ID" },
        { id: "plan", type: "single_select", label: "Plan", options: [{ value: "a", label: "A" }] },
      ],
    },
  ],
} as unknown as FormEngineSchema;

function draw(layout?: Partial<Layout> | "spread") {
  const engine = createEngine(schema, { telemetry: false });
  return render(<FormRenderer engine={engine} layout={layout} />).container;
}

describe("presets", () => {
  it("card keeps labels on top, at comfortable density (1.x)", () => {
    expect(layouts.card.labels).toBe("top");
    expect(layouts.card.density).toBe("comfortable");
  });

  it("spread is compact, labels on top", () => {
    expect(layouts.spread.labels).toBe("top");
    expect(layouts.spread.density).toBe("compact");
  });
});

describe("labels: side", () => {
  it("marks the form, and each field and its label as parts", () => {
    const container = draw({ labels: "side" });
    expect(container.querySelector("form")!.classList.contains("fc-labels--side")).toBe(true);
    const field = container.querySelector('[data-field-id="name"] [data-slot="field"]')!;
    expect(field).not.toBeNull();
    expect(field.querySelector('[data-slot="field-label"]')).toHaveTextContent("Name");
  });

  it("keeps every label tied to its control", () => {
    draw({ labels: "side" });
    expect(screen.getByLabelText("Name")).toBeInTheDocument();
    expect(screen.getByRole("radiogroup", { name: "Plan" })).toBeInTheDocument();
  });

  it("top (the default) adds no class", () => {
    const container = draw();
    expect(container.querySelector("form")!.classList.contains("fc-labels--side")).toBe(false);
  });
});

describe("density: compact", () => {
  it("marks the form", () => {
    expect(draw("spread").querySelector("form")!.classList.contains("fc-density--compact")).toBe(true);
    expect(draw().querySelector("form")!.classList.contains("fc-density--compact")).toBe(false);
  });
});

describe("the stylesheet", () => {
  const css = readFileSync(resolve(process.cwd(), "src/styles/formengine.css"), "utf8");

  it("puts side labels in their own column, controls in the second", () => {
    expect(css).toMatch(/\.fc-labels--side \[data-slot="field"\]\s*\{[^}]*grid-template-columns/);
    expect(css).toMatch(/\[data-slot="field-label"\]\s*\{[^}]*grid-column:\s*1/);
  });

  it("puts labels back on top when the form is too narrow for them", () => {
    expect(css).toMatch(/@container \(max-width: [\d.]+rem\)\s*\{[^}]*\.fc-labels--side/);
  });

  it("tightens spacing through variables when compact", () => {
    expect(css).toMatch(/\.fc-density--compact\s*\{[^}]*--fc-field-gap/);
    expect(css).toMatch(/row-gap:\s*var\(--fc-field-gap/);
  });
});
