import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { createEngine, type FormEngineSchema } from "@squaredr/fieldcraft";
import { FormRenderer, layouts, type Layout } from "../../src";
import { __resetDevWarnings } from "../../src/utils/dev-warnings";

// L2.1 — the `spread` layout: full width, sections on a page (no cards),
// fields placed by natural size, no progress, compact section titles.

afterEach(() => {
  vi.restoreAllMocks();
  __resetDevWarnings();
});

type Q = Record<string, unknown>;
const text = (id: string): Q => ({ id, type: "short_text", label: id });

function form(displayMode: string, sections?: Q[]): FormEngineSchema {
  return {
    id: "spread",
    version: "1.0.0",
    title: "Spread",
    submitAction: { type: "callback" },
    settings: { displayMode },
    sections: sections ?? [
      { id: "person", title: "Person", description: "Who they are", questions: [text("a"), text("b"), text("c")] },
      { id: "deal", title: "Deal", description: "What they want", questions: [text("d")] },
    ],
  } as unknown as FormEngineSchema;
}

function draw(displayMode: string, layout: "spread" | Partial<Layout> = "spread", sections?: Q[]) {
  const engine = createEngine(form(displayMode, sections), { telemetry: false });
  return render(<FormRenderer engine={engine} layout={layout} />).container;
}

const section = (container: HTMLElement, id: string) =>
  container.querySelector<HTMLElement>(`section[aria-labelledby$="fc-section-title-${id}"]`)!;

describe("layouts.spread", () => {
  it("is a page of compact sections, placed automatically, with no progress", () => {
    expect(layouts.spread).toEqual({
      shell: "page",
      progress: "none",
      navigation: "sticky",
      header: "none",
      placement: "auto",
      sections: "compact",
      labels: "top",
      density: "compact",
      choices: "horizontal",
      keys: "none",
      motion: "slide",
      aside: "none",
      maxWidth: "1920px",
    });
  });

  it("card presents sections in full, as 1.x", () => {
    expect(layouts.card.sections).toBe("full");
  });
});

describe("the page shell", () => {
  it("draws sections on the page, not as cards", () => {
    const container = draw("classic");
    const person = section(container, "person");
    expect(person.classList.contains("fc-section--page")).toBe(true);
    expect(person.className).not.toMatch(/bg-card|rounded-xl/);
  });

  it("stepped: no progress bar", () => {
    draw("stepped");
    expect(screen.queryByRole("progressbar")).toBeNull();
  });

  it("gives short fields a responsive column and caps the form at 1920px", () => {
    const container = draw("classic");
    const a = container.querySelector<HTMLElement>('[data-field-id="a"]')!;
    expect(a.style.getPropertyValue("--fc-span")).toBe("var(--fc-auto-span)");
    expect(container.querySelector("form")!.style.maxWidth).toBe("1920px");
  });
});

describe("section presentation", () => {
  it("compact: the title, small; no description", () => {
    const container = draw("classic");
    const title = section(container, "person").querySelector("h2")!;
    expect(title.classList.contains("fc-section-title--compact")).toBe(true);
    expect(screen.queryByText("Who they are")).toBeNull();
  });

  it("full: title and description", () => {
    draw("classic", { sections: "full" });
    expect(screen.getByText("Who they are")).toBeInTheDocument();
  });

  it("hidden: no visible title, but the section keeps its accessible name", () => {
    const container = draw("classic", { sections: "hidden" });
    const title = section(container, "person").querySelector("h2")!;
    expect(title.classList.contains("sr-only")).toBe(true);
    expect(screen.getByRole("region", { name: "Person" })).toBeInTheDocument();
  });

  it("a section's own presentation wins over the layout's", () => {
    draw("classic", "spread", [
      { id: "person", title: "Person", description: "Who they are", presentation: "full", questions: [text("a")] },
      { id: "deal", title: "Deal", description: "What they want", questions: [text("d")] },
    ]);
    expect(screen.getByText("Who they are")).toBeInTheDocument();
    expect(screen.queryByText("What they want")).toBeNull();
  });
});

describe("conversational", () => {
  it("is not a fit: it draws as card and says so once in development", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    draw("conversational");
    draw("conversational");

    expect(screen.getAllByRole("progressbar").length).toBeGreaterThan(0);
    const notes = warn.mock.calls.map((c) => String(c[0])).filter((m) => m.includes("spread"));
    expect(notes).toHaveLength(1);
    expect(notes[0]).toMatch(/conversational/);
  });
});
