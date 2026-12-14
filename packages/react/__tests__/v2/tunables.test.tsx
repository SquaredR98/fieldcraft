import { describe, it, expect, vi, afterEach } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { act, fireEvent, render } from "@testing-library/react";
import { createEngine, type FormEngineSchema } from "@squaredr/fieldcraft";
import { FormRenderer, defaultAutoAdvanceTypes, type FormRendererProps, type LayoutInput } from "../../src";

// Control pass C3 (owner, 2026-12-12): the renderer's numbers and lists are
// settings, not constants.

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const choice = (id: string, type = "single_select") => ({
  id,
  type,
  label: id,
  options: [
    { value: "a", label: `${id} A` },
    { value: "b", label: `${id} B` },
    { value: "c", label: `${id} C` },
  ],
});

function conversational(questions: unknown[], props: Partial<FormRendererProps> = {}) {
  const schema = {
    id: "t",
    version: "1.0.0",
    title: "T",
    submitAction: { type: "callback" },
    settings: { displayMode: "conversational" },
    sections: [{ id: "s", title: "S", questions }],
  } as unknown as FormEngineSchema;
  const engine = createEngine(schema, { telemetry: false });
  const view = render(<FormRenderer engine={engine} {...props} />);
  return { engine, ...view };
}

describe("autoAdvance", () => {
  it("waits the delay you set", () => {
    vi.useFakeTimers();
    const { engine, getByRole } = conversational([choice("one"), choice("two")], {
      autoAdvance: { delay: 1000 },
    });
    fireEvent.click(getByRole("radio", { name: "one B" }));
    act(() => vi.advanceTimersByTime(600));
    expect(engine.getState().currentQuestionId).toBe("one");
    act(() => vi.advanceTimersByTime(500));
    expect(engine.getState().currentQuestionId).toBe("two");
  });

  it("advances on the types you list, and only those", () => {
    vi.useFakeTimers();
    const { engine, getByRole } = conversational([choice("one"), choice("two")], {
      autoAdvance: { types: ["dropdown"] },
    });
    fireEvent.click(getByRole("radio", { name: "one B" }));
    act(() => vi.advanceTimersByTime(2000));
    expect(engine.getState().currentQuestionId).toBe("one");
  });

  it("exports the default list, to extend", () => {
    expect(defaultAutoAdvanceTypes).toContain("single_select");
  });
});

describe("choice keys", () => {
  const keys = (container: HTMLElement) =>
    [...container.querySelectorAll("[data-slot='choice-key']")].map((k) => k.textContent);

  it("numbers: 1, 2, 3", () => {
    const { container, engine } = conversational([choice("one")], { layout: { keys: "numbers" } as LayoutInput });
    expect(keys(container)).toEqual(["1", "2", "3"]);
    fireEvent.keyDown(document, { key: "2" });
    expect(engine.getState().values.one).toBe("b");
  });

  it("your own keys", () => {
    const { container, engine } = conversational([choice("one")], {
      layout: { keys: ["q", "w", "e"] } as LayoutInput,
    });
    expect(keys(container)).toEqual(["Q", "W", "E"]);
    fireEvent.keyDown(document, { key: "e" });
    expect(engine.getState().values.one).toBe("c");
  });

  it("no badge for an option past the last key", () => {
    const { container } = conversational([choice("one")], { layout: { keys: ["q", "w"] } as LayoutInput });
    expect(keys(container)).toEqual(["Q", "W"]);
  });
});

describe("focus layout CSS", () => {
  const css = readFileSync(resolve(__dirname, "../../src/styles/formengine.css"), "utf8");

  it.each(["--fc-header-space", "--fc-footer-space", "--fc-focus-offset", "--fc-focus-button-grow"])(
    "%s can be set by the developer",
    (name) => {
      expect(css).toContain(`var(${name}`);
    },
  );
});
