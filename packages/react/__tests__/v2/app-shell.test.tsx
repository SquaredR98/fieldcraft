import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { createEngine, type FormEngineSchema } from "@squaredr/fieldcraft";
import { FormRenderer, layouts } from "../../src";

// L3 app-shell (owner, 2026-12-12; react-layouts.md 2.3): a pinned header with
// the form title and progress, a scrolling body, and the pinned footer with
// Back beside Next. On a wide screen the form sits in a centred column.

function draw(displayMode: "stepped" | "classic" | "conversational", layout: "app-shell" | "card" = "app-shell") {
  const schema = {
    id: "shell",
    version: "1.0.0",
    title: "Checkout",
    submitAction: { type: "callback" },
    settings: { displayMode },
    sections: [
      { id: "a", title: "About you", questions: [{ id: "name", type: "short_text", label: "Name" }] },
      { id: "b", title: "Delivery", questions: [{ id: "city", type: "short_text", label: "City" }] },
    ],
  } as unknown as FormEngineSchema;
  const engine = createEngine(schema, { telemetry: false });
  const { container } = render(<FormRenderer engine={engine} layout={layout} />);
  const header = () => container.querySelector<HTMLElement>("[data-slot='form-header']");
  return { container, header };
}

describe("the app-shell preset", () => {
  it("pins a header and the footer, in a centred column", () => {
    expect(layouts["app-shell"]).toMatchObject({
      header: "pinned",
      navigation: "sticky",
      align: "center",
    });
    expect(layouts["app-shell"].maxWidth).toBeTruthy();
  });

  it("card and spread have no pinned header", () => {
    expect(layouts.card.header).toBe("none");
    expect(layouts.spread.header).toBe("none");
  });
});

describe("the pinned header", () => {
  it("shows the form title, the step and the progress bar", () => {
    const { header } = draw("stepped");
    expect(header()).not.toBeNull();
    expect(header()).toHaveTextContent("Checkout");
    expect(header()).toHaveTextContent("Step 1 of 2");
    expect(within(header()!).getByRole("progressbar")).toBeInTheDocument();
  });

  it("is the only progress bar on the page", () => {
    draw("stepped");
    expect(screen.getAllByRole("progressbar")).toHaveLength(1);
  });

  it("follows the step", () => {
    const { header } = draw("stepped");
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(header()).toHaveTextContent("Step 2 of 2");
  });

  it("counts questions in conversational mode", () => {
    const { header } = draw("conversational");
    expect(header()).toHaveTextContent("Step 1 of 2");
  });

  it("classic has no steps: the title only", () => {
    const { header } = draw("classic");
    expect(header()).toHaveTextContent("Checkout");
    expect(header()).not.toHaveTextContent(/Step/);
    expect(within(header()!).queryByRole("progressbar")).toBeNull();
  });

  it("puts Back beside Next in the pinned footer", () => {
    draw("stepped");
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    const back = screen.getByRole("button", { name: "Back" });
    expect(back.closest(".fc-nav--sticky")).toBe(screen.getByRole("button", { name: /submit/i }).closest(".fc-nav--sticky"));
  });

  it("is absent under card", () => {
    const { header } = draw("stepped", "card");
    expect(header()).toBeNull();
  });
});

describe("the stylesheet", () => {
  const css = readFileSync(resolve(process.cwd(), "src/styles/formengine.css"), "utf8");

  it("pins the header to the top of the screen, full width", () => {
    const rule = css.match(/\.fc-form-header\s*\{([^}]*)\}/)?.[1] ?? "";
    expect(rule).toMatch(/position:\s*fixed/);
    expect(rule).toMatch(/top:\s*0/);
    expect(rule).toMatch(/inset-inline:\s*0/);
    expect(rule).toMatch(/safe-area-inset-top/);
  });

  it("leaves room for the header, and keeps a focused field below it", () => {
    expect(css).toMatch(/\.fc-form--pinned-header\s*\{[^}]*padding-top/);
    expect(css).toMatch(/\.fc-form--pinned-header[^{]*\{[^}]*scroll-margin-top/);
  });
});
