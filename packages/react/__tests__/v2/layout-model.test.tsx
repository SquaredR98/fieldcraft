import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { createEngine, type FormEngineSchema } from "@squaredr/fieldcraft";
import { FormRenderer, layouts, type Layout } from "../../src";

// L1.1 — the layout model. A layout is a plain object; `card` is the 1.x
// layout and the default. Only values that work are in the type.

const MODES = ["classic", "stepped", "conversational"] as const;

function schema(displayMode: string, settings: Record<string, unknown> = {}): FormEngineSchema {
  return {
    id: `layout-${displayMode}`,
    version: "1.0.0",
    title: "Layout",
    submitAction: { type: "callback" },
    settings: { displayMode, ...settings },
    sections: [
      { id: "a", title: "A", questions: [{ id: "name", type: "short_text", label: "Your name" }] },
      { id: "b", title: "B", questions: [{ id: "more", type: "short_text", label: "More" }] },
    ],
  } as unknown as FormEngineSchema;
}

function html(displayMode: string, props: Record<string, unknown> = {}, settings = {}) {
  const engine = createEngine(schema(displayMode, settings), { telemetry: false });
  // Each form gets its own id prefix; compare the markup without it.
  return render(<FormRenderer engine={engine} {...props} />).container.innerHTML.replace(
    /fc_[A-Za-z0-9]+_/g,
    "",
  );
}

const progress = () => screen.queryByRole("progressbar");
const navButtons = () => screen.queryAllByRole("button", { name: /next|back|submit/i });

describe("layouts.card", () => {
  it("is the 1.x layout, as a plain object, with the buttons pinned on phones", () => {
    const card: Layout = layouts.card;
    expect(card).toEqual({
      shell: "card",
      progress: "top",
      navigation: "responsive",
      header: "none",
      placement: "stack",
      sections: "full",
      labels: "top",
      density: "comfortable",
      choices: "vertical",
      keys: "none",
      motion: "slide",
      aside: "none",
    });
  });

  it.each(MODES)("%s: layout=\"card\", layout={card} and no layout draw the same HTML", (mode) => {
    const none = html(mode);
    expect(html(mode, { layout: "card" })).toBe(none);
    expect(html(mode, { layout: layouts.card })).toBe(none);
  });
});

describe("progress", () => {
  it.each(["stepped", "conversational"])("%s: progress \"none\" draws no progress", (mode) => {
    html(mode, { layout: { progress: "none" } });
    expect(progress()).toBeNull();
  });

  it("conversational: progress \"none\" also drops the question counter", () => {
    html("conversational", { layout: { progress: "none" } });
    expect(screen.queryByText("1 / 2")).toBeNull();
  });

  it.each(["stepped", "conversational"])("%s: settings.showProgress false means progress \"none\"", (mode) => {
    html(mode, {}, { showProgress: false });
    expect(progress()).toBeNull();
  });

  it.each(["stepped", "conversational"])("%s: progress \"top\" keeps the mode's own progress", (mode) => {
    html(mode, { layout: { progress: "top" } });
    expect(progress()).not.toBeNull();
  });
});

describe("navigation", () => {
  it.each(MODES)("%s: navigation \"none\" draws no buttons", (mode) => {
    html(mode, { layout: { navigation: "none" } });
    expect(navButtons()).toHaveLength(0);
  });

  it.each(MODES)("%s: hideNavigation is the same as navigation \"none\"", (mode) => {
    expect(html(mode, { hideNavigation: true })).toBe(html(mode, { layout: { navigation: "none" } }));
  });
});

describe("a partial layout", () => {
  it("fills the rest from card", () => {
    // Only `progress` given: navigation stays inline.
    html("stepped", { layout: { progress: "none" } });
    expect(navButtons()).not.toHaveLength(0);
  });
});
