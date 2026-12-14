import { describe, it, expect, vi, afterEach } from "vitest";
import { act, render, screen } from "@testing-library/react";
import { createEngine, type FormEngineSchema } from "@squaredr/fieldcraft";
import { FormRenderer } from "../../src";

// A conversational form focuses its question so the respondent can type at
// once. On first render it must not pull the page: a form further down a page
// took focus on load and the browser scrolled to it. So the first focus happens
// only when the form is on screen, and never scrolls; later questions (the
// respondent is answering) are focused as before.

const schema = {
  id: "first-focus",
  version: "1.0.0",
  title: "First focus",
  submitAction: { type: "callback" },
  settings: { displayMode: "conversational", allowDraftSave: false },
  sections: [
    {
      id: "a",
      title: "A",
      questions: [
        { id: "name", type: "short_text", label: "Name" },
        { id: "city", type: "short_text", label: "City" },
      ],
    },
  ],
} as unknown as FormEngineSchema;

function placeForm(top: number) {
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
    top,
    bottom: top + 400,
    left: 0,
    right: 600,
    width: 600,
    height: 400,
    x: 0,
    y: top,
    toJSON: () => ({}),
  } as DOMRect);
}

function draw() {
  const engine = createEngine(schema, { telemetry: false });
  const focus = vi.spyOn(HTMLElement.prototype, "focus");
  render(<FormRenderer engine={engine} />);
  return { engine, focus };
}

afterEach(() => vi.restoreAllMocks());

describe("a conversational form's first focus", () => {
  it("is skipped when the form is below the fold, so the page does not jump", () => {
    placeForm(5000);
    const { focus } = draw();

    expect(focus).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(document.body);
  });

  it("happens without scrolling when the form is on screen", () => {
    placeForm(100);
    const { focus } = draw();

    expect(focus).toHaveBeenCalledWith({ preventScroll: true });
    expect(document.activeElement).toBe(screen.getByLabelText("Name"));
  });

  it("is skipped when the form starts on screen but its field is below the fold", () => {
    const box = (top: number) => ({ top, bottom: top + 40, left: 0, right: 600, width: 600, height: 40 }) as DOMRect;
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
      return this.matches("input") ? box(2000) : box(100);
    });
    const { focus } = draw();

    expect(focus).not.toHaveBeenCalled();
  });

  it("is skipped when the field is off to the side (a carousel, a closed drawer)", () => {
    const box = { top: 100, bottom: 140, left: -900, right: -300, width: 600, height: 40 } as DOMRect;
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(box);
    const { focus } = draw();

    expect(focus).not.toHaveBeenCalled();
  });

  it("still follows the respondent to the next question", () => {
    placeForm(5000);
    const { engine } = draw();

    act(() => {
      engine.setValue("name", "Ada");
      engine.nextQuestion();
    });

    expect(document.activeElement).toBe(screen.getByLabelText("City"));
  });
});
