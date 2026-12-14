import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { render, screen } from "@testing-library/react";
import { createEngine, type FormEngineSchema } from "@squaredr/fieldcraft";
import { FormRenderer, layouts, type Layout } from "../../src";

// L2.2 — navigation "sticky": the buttons in a bar that stays at the bottom
// of the screen while the form scrolls. Fields keep clear of it.

const MODES = ["classic", "stepped", "conversational"] as const;

function draw(displayMode: string, layout: Partial<Layout>, props = {}) {
  const schema = {
    id: "sticky",
    version: "1.0.0",
    title: "Sticky",
    submitAction: { type: "callback" },
    settings: { displayMode },
    sections: [
      { id: "a", title: "A", questions: [{ id: "one", type: "short_text", label: "One" }] },
      { id: "b", title: "B", questions: [{ id: "two", type: "short_text", label: "Two" }] },
    ],
  } as unknown as FormEngineSchema;
  const engine = createEngine(schema, { telemetry: false });
  return render(<FormRenderer engine={engine} layout={layout} {...props} />).container;
}

const primary = () => screen.getByRole("button", { name: /next|submit/i });

describe("navigation: sticky", () => {
  it("is spread's default", () => {
    expect(layouts.spread.navigation).toBe("sticky");
  });

  it.each(MODES)("%s: the buttons sit in the sticky bar", (mode) => {
    const container = draw(mode, { navigation: "sticky" });
    const bar = container.querySelector(".fc-nav--sticky");
    expect(bar).not.toBeNull();
    expect(bar!.contains(primary())).toBe(true);
  });

  it.each(MODES)("%s: the form is marked, so fields keep clear of the bar", (mode) => {
    const container = draw(mode, { navigation: "sticky" });
    expect(container.querySelector("form")!.classList.contains("fc-form--sticky-nav")).toBe(true);
  });

  it.each(MODES)("%s: inline (card) has no bar", (mode) => {
    const container = draw(mode, {});
    expect(container.querySelector(".fc-nav--sticky")).toBeNull();
    expect(container.querySelector("form")!.classList.contains("fc-form--sticky-nav")).toBe(false);
  });

  it("hideNavigation still wins", () => {
    const container = draw("classic", { navigation: "sticky" }, { hideNavigation: true });
    expect(container.querySelector(".fc-nav--sticky")).toBeNull();
    expect(screen.queryByRole("button", { name: /submit/i })).toBeNull();
  });
});

describe("the stylesheet", () => {
  const css = readFileSync(resolve(process.cwd(), "src/styles/formengine.css"), "utf8");

  // Owner, 2026-12-12 (react-layouts.md 7a): pinned to the screen, edge to edge.
  it("pins the bar to the bottom of the screen, full width, on a surface", () => {
    const bar = css.match(/\.fc-nav--sticky\s*\{([^}]*)\}/)?.[1] ?? "";
    expect(bar).toMatch(/position:\s*fixed/);
    expect(bar).toMatch(/inset-inline:\s*0/);
    expect(bar).toMatch(/bottom:\s*0/);
    expect(bar).toMatch(/background/);
    expect(bar).toMatch(/safe-area-inset-bottom/);
  });

  it("leaves room at the end of the form, so the last fields scroll above the bar", () => {
    expect(css).toMatch(/\.fc-form--sticky-nav\s*\{[^}]*padding-bottom/);
  });

  it("keeps a focused field from scrolling under the bar", () => {
    expect(css).toMatch(/\.fc-form--sticky-nav[^{]*\{[^}]*scroll-margin-bottom/);
  });
});
