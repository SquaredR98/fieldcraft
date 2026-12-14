import { describe, it, expect, vi, afterEach } from "vitest";
import { fireEvent, render } from "@testing-library/react";
import { createEngine, type FormEngineSchema } from "@squaredr/fieldcraft";
import { FormRenderer, layouts, type LayoutInput } from "../../src";
import { resolveLayout } from "../../src/layouts/layout";

// Control pass C2 (owner, 2026-12-12): our fallbacks correct a preset, never
// a value the developer set. An explicit value is kept, with a dev warning.

afterEach(() => vi.restoreAllMocks());
const quiet = () => vi.spyOn(console, "warn").mockImplementation(() => {});

describe("layout fallbacks", () => {
  it("still correct a preset named for the wrong display mode", () => {
    quiet();
    expect(resolveLayout("spread", { displayMode: "conversational" }).shell).toBe("card");
    expect(resolveLayout("focus", { displayMode: "classic" }).shell).toBe("card");
  });

  it("keep an explicit layout object, and say so in development", () => {
    const warn = quiet();
    const page = resolveLayout({ shell: "page", placement: "auto" }, { displayMode: "conversational" });
    expect(page).toMatchObject({ shell: "page", placement: "auto" });
    const focus = resolveLayout({ ...layouts.focus }, { displayMode: "classic" });
    expect(focus).toMatchObject({ shell: "focus", header: "chapters" });
    expect(warn).toHaveBeenCalled();
  });
});

describe("letter keys", () => {
  it("stay off by default outside conversational, even on the focus preset", () => {
    expect(resolveLayout("focus", { displayMode: "stepped" }).keys).toBe("none");
  });

  it("are kept when set explicitly", () => {
    expect(resolveLayout({ keys: "letters" }, { displayMode: "stepped" }).keys).toBe("letters");
  });

  function stepped(layout: LayoutInput, questions: unknown[]) {
    const schema = {
      id: "k",
      version: "1.0.0",
      title: "K",
      submitAction: { type: "callback" },
      settings: { displayMode: "stepped" },
      sections: [{ id: "s", title: "S", questions }],
    } as unknown as FormEngineSchema;
    const engine = createEngine(schema, { telemetry: false });
    const view = render(<FormRenderer engine={engine} layout={layout} />);
    return { engine, ...view };
  }
  const choice = (id: string) => ({
    id,
    type: "single_select",
    label: id,
    options: [
      { value: "a", label: `${id} A` },
      { value: "b", label: `${id} B` },
    ],
  });

  it("with one choice question on screen, pick in it", () => {
    const { engine, container } = stepped({ keys: "letters" }, [
      { id: "name", type: "short_text", label: "Name" },
      choice("one"),
    ]);
    expect(container.querySelectorAll("[data-slot='choice-key']")).toHaveLength(2);
    fireEvent.keyDown(document, { key: "b" });
    expect(engine.getState().values.one).toBe("b");
  });

  it("with several, pick in the one that has focus, and do nothing otherwise", () => {
    const { engine, getByRole } = stepped({ keys: "letters" }, [choice("one"), choice("two")]);
    fireEvent.keyDown(document, { key: "b" });
    expect(engine.getState().values.one).toBeUndefined();
    expect(engine.getState().values.two).toBeUndefined();

    const radio = getByRole("radio", { name: "two A" });
    radio.focus();
    fireEvent.keyDown(radio, { key: "b" });
    expect(engine.getState().values.two).toBe("b");
    expect(engine.getState().values.one).toBeUndefined();
  });
});
