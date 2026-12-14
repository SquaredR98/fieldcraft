import { describe, it, expect, vi, afterEach } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { createEngine, type FormEngineSchema } from "@squaredr/fieldcraft";
import { FormRenderer, layouts } from "../../src";
import { resolveLayout } from "../../src/layouts/layout";

// L4 focus (owner, 2026-12-12): one question at a time, large and centred.
// The header carries Back and the chapter ("Part 2 of 4 · Delivery") over a
// bar with one segment per section; choices take letter keys.

function draw(displayMode: "conversational" | "stepped" | "classic" = "conversational") {
  const schema = {
    id: "focus",
    version: "1.0.0",
    title: "Intake",
    submitAction: { type: "callback" },
    settings: { displayMode },
    sections: [
      {
        id: "a",
        title: "About you",
        questions: [
          { id: "name", type: "short_text", label: "Name" },
          {
            id: "colour",
            type: "single_select",
            label: "Colour",
            options: [
              { value: "red", label: "Red" },
              { value: "green", label: "Green" },
              { value: "blue", label: "Blue" },
            ],
          },
        ],
      },
      {
        id: "b",
        title: "Delivery",
        questions: [
          {
            id: "extras",
            type: "multi_select",
            label: "Extras",
            options: [
              { value: "gift", label: "Gift wrap" },
              { value: "note", label: "Note" },
            ],
          },
        ],
      },
    ],
  } as unknown as FormEngineSchema;
  const engine = createEngine(schema, { telemetry: false });
  const { container } = render(<FormRenderer engine={engine} layout="focus" autoAdvance={false} />);
  const header = () => container.querySelector<HTMLElement>("[data-slot='form-header']")!;
  const next = () => fireEvent.click(screen.getByRole("button", { name: "Next" }));
  return { engine, container, header, next };
}

afterEach(() => vi.restoreAllMocks());

describe("the focus preset", () => {
  it("is a centred column with chapter header, sticky footer and letter keys", () => {
    expect(layouts.focus).toMatchObject({
      shell: "focus",
      header: "chapters",
      navigation: "sticky",
      keys: "letters",
      align: "center",
    });
  });

  it("other presets take no letter keys", () => {
    expect(layouts.card.keys).toBe("none");
    expect(layouts.spread.keys).toBe("none");
    expect(layouts["app-shell"].keys).toBe("none");
  });

  it("marks the form so the question can sit large and centred", () => {
    const { container } = draw();
    expect(container.querySelector("form")).toHaveClass("fc-form--focus");
  });
});

describe("the chapter header", () => {
  it("names the part and its section", () => {
    const { header } = draw();
    expect(header()).toHaveTextContent("Part 1 of 2 · About you");
  });

  it("draws one segment per section, the current one marked", () => {
    const { header } = draw();
    const segments = header().querySelectorAll("[data-slot='chapter-segment']");
    expect(segments).toHaveLength(2);
    expect(segments[0]).toHaveAttribute("data-state", "current");
    expect(segments[1]).toHaveAttribute("data-state", "upcoming");
    expect(within(header()).getByRole("progressbar")).toHaveAttribute("aria-valuetext", "Part 1 of 2");
  });

  it("moves to the next part with the question", () => {
    const { header, next } = draw();
    next();
    next();
    expect(header()).toHaveTextContent("Part 2 of 2 · Delivery");
    const segments = header().querySelectorAll("[data-slot='chapter-segment']");
    expect(segments[0]).toHaveAttribute("data-state", "done");
    expect(segments[1]).toHaveAttribute("data-state", "current");
  });

  it("counts sections in stepped mode too", () => {
    const { header, next } = draw("stepped");
    expect(header()).toHaveTextContent("Part 1 of 2 · About you");
    next();
    expect(header()).toHaveTextContent("Part 2 of 2 · Delivery");
  });
});

describe("Back", () => {
  it("lives in the header, not the footer", () => {
    const { header, next } = draw();
    next();
    const backs = screen.getAllByRole("button", { name: "Back" });
    expect(backs).toHaveLength(1);
    expect(header()).toContainElement(backs[0]);
  });

  it("is disabled on the first step and goes back from later ones", () => {
    const { engine, next } = draw();
    expect(screen.getByRole("button", { name: "Back" })).toBeDisabled();
    next();
    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(engine.getState().currentQuestionId).toBe("name");
  });

  it("works in stepped mode", () => {
    const { engine, next } = draw("stepped");
    next();
    expect(screen.getAllByRole("button", { name: "Back" })).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(engine.getState().currentSectionId).toBe("a");
  });
});

describe("letter keys", () => {
  it("label each choice A, B, C", () => {
    const { container, next } = draw();
    next();
    const keys = [...container.querySelectorAll("[data-slot='choice-key']")].map((k) => k.textContent);
    expect(keys).toEqual(["A", "B", "C"]);
  });

  it("pressing a letter picks that choice", () => {
    const { engine, next } = draw();
    next();
    fireEvent.keyDown(document, { key: "b" });
    expect(engine.getState().values.colour).toBe("green");
  });

  it("toggle a multiple choice", () => {
    const { engine, next } = draw();
    next();
    fireEvent.keyDown(document, { key: "a" });
    next();
    fireEvent.keyDown(document, { key: "B" });
    expect(engine.getState().values.extras).toEqual(["note"]);
    fireEvent.keyDown(document, { key: "b" });
    expect(engine.getState().values.extras).toEqual([]);
  });

  it("leave typing alone", () => {
    const { engine } = draw();
    const input = screen.getByLabelText(/^Name/);
    fireEvent.keyDown(input, { key: "a" });
    expect(engine.getState().values.colour).toBeUndefined();
  });

  it("ignore letters past the last choice and shortcuts with a modifier", () => {
    const { engine, next } = draw();
    next();
    fireEvent.keyDown(document, { key: "z" });
    fireEvent.keyDown(document, { key: "a", ctrlKey: true });
    expect(engine.getState().values.colour).toBeUndefined();
  });

  it("are off when several questions share the screen", () => {
    const { container } = draw("stepped");
    expect(container.querySelector("[data-slot='choice-key']")).toBeNull();
  });
});

describe("classic mode", () => {
  it("has nothing to show one at a time, so it falls back to card with a warning", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const frame = resolveLayout("focus", { displayMode: "classic" });
    expect(frame.shell).toBe("card");
    expect(frame.header).toBe("none");
    expect(warn).toHaveBeenCalled();
  });
});
