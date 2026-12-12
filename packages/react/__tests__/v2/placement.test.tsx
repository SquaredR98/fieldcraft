import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { render } from "@testing-library/react";
import { createEngine, validateSchema, type FormEngineSchema } from "@squaredr/fieldcraft";
import { FormRenderer, type Layout } from "../../src";
import { spanOf } from "../../src/layouts/placement";

// L1.3 — placement. A section's fields sit on a 12-column grid. A field's span
// comes from, in order: `layout.span`, `layout.width`, `layout.columns`
// (12 / N, as 1.x grouped adjacent fields), the type's natural size when the
// layout places automatically, and otherwise a full row.

type Q = Record<string, unknown>;

function form(questions: Q[]): FormEngineSchema {
  return {
    id: "placement",
    version: "1.0.0",
    title: "Placement",
    submitAction: { type: "callback" },
    settings: { displayMode: "classic" },
    sections: [{ id: "s", title: "S", questions }],
  } as unknown as FormEngineSchema;
}

function draw(questions: Q[], layout?: Partial<Layout>) {
  const engine = createEngine(form(questions), { telemetry: false });
  const { container } = render(<FormRenderer engine={engine} layout={layout} />);
  const item = (id: string) => container.querySelector<HTMLElement>(`[data-field-id="${id}"]`)!;
  return { container, item };
}

const text = (id: string, layout?: Q): Q => ({ id, type: "short_text", label: id, layout });

describe("spanOf", () => {
  const q = (type: string, layout?: Q) => ({ id: "q", type, label: "Q", layout }) as never;

  it("is a full row by default (card stacks, as 1.x)", () => {
    expect(spanOf(q("short_text"), "stack")).toBe(12);
  });

  it("follows width: full 12, half 6, third 4", () => {
    expect(spanOf(q("short_text", { width: "full" }), "stack")).toBe(12);
    expect(spanOf(q("short_text", { width: "half" }), "stack")).toBe(6);
    expect(spanOf(q("short_text", { width: "third" }), "stack")).toBe(4);
  });

  it("follows 1.x columns as 12 / N", () => {
    expect(spanOf(q("short_text", { columns: 2 }), "stack")).toBe(6);
    expect(spanOf(q("short_text", { columns: 3 }), "stack")).toBe(4);
  });

  it("an explicit span wins over width and columns", () => {
    expect(spanOf(q("short_text", { span: 5, width: "half", columns: 3 }), "stack")).toBe(5);
  });

  it("auto placement: short fields take one responsive column, wide ones a full row", () => {
    // The column count follows the form's width (see the stylesheet test).
    expect(spanOf(q("date"), "auto")).toBe("auto");
    expect(spanOf(q("short_text"), "auto")).toBe("auto");
    expect(spanOf(q("phone"), "auto")).toBe("auto");
    expect(spanOf(q("long_text"), "auto")).toBe(12);
  });

  it.each([
    "section_header", "info_block", "rich-text", "image", "video", "divider", "spacer",
    "page_break", "welcome-screen", "thank-you-screen",
  ])("auto placement gives the display type %s a full row", (type) => {
    expect(spanOf(q(type), "auto")).toBe(12);
  });

  it("auto placement: legal name spans three responsive columns", () => {
    expect(spanOf(q("legal_name"), "auto")).toBe("auto-3");
  });

  it("auto placement: a date range takes one column, so dates share a row", () => {
    expect(spanOf(q("date_range"), "auto")).toBe("auto");
  });

  it("three responsive columns render as three times the column span, at most a full row", () => {
    const { item } = draw([{ id: "n", type: "legal_name", label: "Name" }], { placement: "auto" });
    expect(item("n").style.getPropertyValue("--fc-span")).toBe(
      "min(12, calc(var(--fc-auto-span) * 3))",
    );
  });

  it("a hint still beats the natural size", () => {
    expect(spanOf(q("long_text", { width: "half" }), "auto")).toBe(6);
  });
});

describe("in the rendered form", () => {
  it("puts the section's fields on one grid", () => {
    const { container } = draw([text("a"), text("b")]);
    expect(container.querySelectorAll(".fc-field-grid")).toHaveLength(1);
  });

  it("a full-row field carries no span style (the 1.x field markup)", () => {
    const { item } = draw([text("a")]);
    expect(item("a").style.getPropertyValue("--fc-span")).toBe("");
  });

  it("two half-width fields share a row", () => {
    const { item } = draw([text("a", { width: "half" }), text("b", { width: "half" })]);
    expect(item("a").style.getPropertyValue("--fc-span")).toBe("6");
    expect(item("b").style.getPropertyValue("--fc-span")).toBe("6");
  });

  it("newRow starts the field on a new row", () => {
    const { item } = draw([text("a", { width: "half" }), text("b", { width: "half", newRow: true })]);
    expect(item("b").style.getPropertyValue("--fc-start")).toBe("1");
    expect(item("a").style.getPropertyValue("--fc-start")).toBe("");
  });

  it("order moves a field in the DOM too, so tab and reading order match the screen", () => {
    const { container } = draw([text("a", { order: 2 }), text("b"), text("c", { order: -1 })]);
    const drawn = [...container.querySelectorAll("[data-field-id]")].map((el) =>
      el.getAttribute("data-field-id"),
    );
    expect(drawn).toEqual(["c", "b", "a"]);
  });

  it("auto placement gives every short field the same responsive column", () => {
    const { item } = draw(
      [text("a"), { id: "p", type: "phone", label: "p" }, { id: "d", type: "date", label: "d" }],
      { placement: "auto" },
    );
    for (const id of ["a", "p", "d"]) {
      expect(item(id).style.getPropertyValue("--fc-span")).toBe("var(--fc-auto-span)");
    }
  });

  it("a field's own layout.style and className still apply", () => {
    // 1.x dropped both: the schema parser did not list them.
    const { item } = draw([
      text("a", { width: "half", style: { color: "red" }, className: "fc-custom" }),
    ]);
    expect(item("a").style.color).toBe("red");
    expect(item("a").classList.contains("fc-custom")).toBe(true);
    expect(item("a").style.getPropertyValue("--fc-span")).toBe("6");
  });
});

describe("the stylesheet", () => {
  const css = readFileSync(resolve(process.cwd(), "src/styles/formengine.css"), "utf8");

  it("defines the grid and reads the span and start", () => {
    expect(css).toMatch(/\.fc-field-grid\s*\{[^}]*grid-template-columns:\s*repeat\(12/);
    expect(css).toMatch(/var\(--fc-span,\s*12\)/);
    expect(css).toMatch(/var\(--fc-start,\s*auto\)/);
  });

  it("auto columns: 1 per row, then 2 from 600px, 3 from 1000px, 4 from 1400px of form width", () => {
    // The span a short field takes out of 12, per width of the form itself.
    expect(css).toMatch(/\.fc-field-grid > \*\s*\{[^}]*--fc-auto-span:\s*12/);
    expect(css).toMatch(/@container \(min-width: 37\.5rem\)\s*\{[^}]*--fc-auto-span:\s*6/);
    expect(css).toMatch(/@container \(min-width: 62\.5rem\)\s*\{[^}]*--fc-auto-span:\s*4/);
    expect(css).toMatch(/@container \(min-width: 87\.5rem\)\s*\{[^}]*--fc-auto-span:\s*3/);
  });

  it("goes to one column when the form is narrow (container, not viewport)", () => {
    expect(css).toMatch(/container-type:\s*inline-size/);
    expect(css).toMatch(/@container[^{]*\{[^}]*\.fc-field-grid/);
  });
});

describe("the schema", () => {
  const withLayout = (layout: Q) => form([text("a", layout)]);

  it("accepts span, newRow and order", () => {
    expect(() => validateSchema(withLayout({ span: 6, newRow: true, order: 1 }))).not.toThrow();
  });

  it.each([0, 13, 1.5])("rejects span %s", (span) => {
    expect(() => validateSchema(withLayout({ span }))).toThrow();
  });
});
