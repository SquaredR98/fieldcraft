import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { createEngine, type FormEngineSchema, type FormEngineTheme } from "@squaredr/fieldcraft";
import { FormRenderer } from "../../src";

// L1.2 — theme.layout works. 1.x accepted four settings; two did nothing and
// one half-worked. They now feed the layout: preset, then theme, then an
// explicit `layout` prop.

function schema(displayMode: string): FormEngineSchema {
  return {
    id: `lt-${displayMode}`,
    version: "1.0.0",
    title: "Layout theme",
    submitAction: { type: "callback" },
    settings: { displayMode },
    sections: [
      { id: "a", title: "A", questions: [{ id: "one", type: "short_text", label: "One" }] },
      { id: "b", title: "B", questions: [{ id: "two", type: "short_text", label: "Two" }] },
    ],
  } as unknown as FormEngineSchema;
}

function draw(displayMode: string, layout: FormEngineTheme["layout"], props = {}) {
  const engine = createEngine(schema(displayMode), { telemetry: false });
  const { container } = render(<FormRenderer engine={engine} theme={{ layout }} {...props} />);
  return container.querySelector("form")!;
}

/** True when `a` comes before `b` in the document. */
const before = (a: Element, b: Element) =>
  Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);

const nextButton = () => screen.getByRole("button", { name: /next/i });

describe("maxWidth and alignment", () => {
  it("maxWidth limits the form's width", () => {
    expect(draw("stepped", { maxWidth: "560px" }).style.maxWidth).toBe("560px");
  });

  it("center centres the limited form", () => {
    const form = draw("stepped", { maxWidth: "560px", alignment: "center" });
    expect(form.style.marginLeft).toBe("auto");
    expect(form.style.marginRight).toBe("auto");
  });

  it("left keeps it at the start", () => {
    const form = draw("stepped", { maxWidth: "560px", alignment: "left" });
    expect(form.style.marginLeft).not.toBe("auto");
  });

  it("without them the form carries no inline style (the 1.x output)", () => {
    expect(draw("stepped", {}).getAttribute("style")).toBeNull();
  });

  it("an explicit layout overrides the theme", () => {
    const form = draw("stepped", { maxWidth: "560px" }, { layout: { maxWidth: "720px" } });
    expect(form.style.maxWidth).toBe("720px");
  });
});

describe("progressPosition", () => {
  it.each(["stepped", "conversational"])(
    "%s: bottom puts progress after the navigation",
    (mode) => {
      draw(mode, { progressPosition: "bottom" });
      expect(before(nextButton(), screen.getByRole("progressbar"))).toBe(true);
    },
  );

  it.each(["stepped", "conversational"])("%s: top (the default) puts it before", (mode) => {
    draw(mode, {});
    expect(before(screen.getByRole("progressbar"), nextButton())).toBe(true);
  });

  it.each(["stepped", "conversational"])("%s: none hides it", (mode) => {
    draw(mode, { progressPosition: "none" });
    expect(screen.queryByRole("progressbar")).toBeNull();
  });

  it("an explicit layout overrides the theme", () => {
    draw("stepped", { progressPosition: "bottom" }, { layout: { progress: "top" } });
    expect(before(screen.getByRole("progressbar"), nextButton())).toBe(true);
  });

  it("settings.showProgress false still wins", () => {
    const engine = createEngine(
      { ...schema("stepped"), settings: { displayMode: "stepped", showProgress: false } },
      { telemetry: false },
    );
    render(<FormRenderer engine={engine} theme={{ layout: { progressPosition: "bottom" } }} />);
    expect(screen.queryByRole("progressbar")).toBeNull();
  });
});

describe("sectionLayout", () => {
  it("card, flat and bordered draw different sections", () => {
    const classes = (["card", "flat", "bordered"] as const).map((sectionLayout) => {
      const form = draw("stepped", { sectionLayout });
      const cls = form.querySelector("section")!.className;
      form.ownerDocument.body.innerHTML = "";
      return cls;
    });
    expect(new Set(classes).size).toBe(3);
  });
});
