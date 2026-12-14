import { describe, it, expect, beforeAll } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fireEvent, render } from "@testing-library/react";
import { createEngine, type FormEngineSchema } from "@squaredr/fieldcraft";
import { FormRenderer } from "../../src";

// Dropdowns and popovers were portalled to the end of <body>, outside the
// element that carries the theme's CSS variables, so they always drew in
// the default (light) colours. They now render inside the themed form.
// Long lists were also as tall as the page; they are capped and scroll.

beforeAll(() => {
  // Radix needs these in jsdom.
  Element.prototype.hasPointerCapture ??= () => false;
  Element.prototype.releasePointerCapture ??= () => {};
  Element.prototype.scrollIntoView ??= () => {};
});

const schema = {
  id: "pop",
  version: "1.0.0",
  title: "Pop",
  submitAction: { type: "callback" },
  settings: { displayMode: "classic" },
  sections: [
    {
      id: "s",
      title: "S",
      questions: [
        { id: "pick", type: "dropdown", label: "Pick", options: [{ value: "a", label: "Alpha" }] },
        { id: "when", type: "date", label: "When" },
      ],
    },
  ],
} as unknown as FormEngineSchema;

const DARK = { colors: { surface: "#101010", text: "#fafafa" } };

function draw() {
  const engine = createEngine(schema, { telemetry: false });
  const view = render(<FormRenderer engine={engine} theme={DARK} />);
  // The element that carries the theme's variables.
  const themed = view.container.querySelector<HTMLElement>("[style*='--popover']")!;
  const slot = (name: string) => view.container.querySelector<HTMLElement>(`[data-slot="${name}"]`)!;
  return { themed, slot };
}

describe("portalled content follows the theme", () => {
  it("a select's list renders inside the themed element", () => {
    const { themed, slot } = draw();
    expect(themed).not.toBeNull();
    fireEvent.keyDown(slot("select-trigger"), { key: "ArrowDown" });

    const list = document.querySelector('[data-slot="select-content"]');
    expect(list).not.toBeNull();
    expect(themed.contains(list)).toBe(true);
  });

  it("the date popover renders inside the themed element", () => {
    const { themed, slot } = draw();
    fireEvent.click(slot("popover-trigger"));

    const popover = document.querySelector('[data-slot="popover-content"]');
    expect(popover).not.toBeNull();
    expect(themed.contains(popover)).toBe(true);
  });
});

describe("long lists", () => {
  it("are capped and scroll, instead of running the height of the page", () => {
    const source = readFileSync(resolve(process.cwd(), "src/components/ui/select.tsx"), "utf8");
    expect(source).toMatch(/position = "popper"/);
    expect(source).toMatch(/max-h-72/);
  });
});
