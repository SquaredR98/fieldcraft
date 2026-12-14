import { describe, it, expect } from "vitest";
import { highlightParts } from "../../../utils/docs/search-text";

// Search results arrive as text with <mark> around the match and a little
// Markdown. They are split into plain parts, never rendered as HTML.

describe("highlightParts", () => {
  it("splits on <mark> and drops Markdown emphasis and code ticks", () => {
    expect(highlightParts("**<mark>Conditional</mark> visibility** with `showIf`")).toEqual([
      { text: "Conditional", mark: true },
      { text: " visibility with showIf", mark: false },
    ]);
  });

  it("keeps any other markup as text", () => {
    const parts = highlightParts('<img src=x onerror="alert(1)"> <mark>a</mark>');
    expect(parts[0]).toEqual({ text: '<img src=x onerror="alert(1)"> ', mark: false });
    expect(parts[1]).toEqual({ text: "a", mark: true });
  });

  it("returns plain text whole", () => {
    expect(highlightParts("Introduction")).toEqual([{ text: "Introduction", mark: false }]);
  });
});
