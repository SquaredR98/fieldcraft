import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { createEngine, type FormEngineSchema } from "@squaredr/fieldcraft";
import { FormRenderer, layouts, type AsideSlotProps, type LayoutInput } from "../../src";

// L5 split (owner, 2026-12-13): a tinted side panel with the current
// section's intro over the journey (sections done / current / upcoming);
// fields beside it. On a phone the panel becomes a strip on top.

function draw(displayMode: "stepped" | "conversational" | "classic", layout: LayoutInput = "split", slots?: object) {
  const schema = {
    id: "split",
    version: "1.0.0",
    title: "Welcome",
    submitAction: { type: "callback" },
    settings: { displayMode },
    sections: [
      {
        id: "team",
        title: "Your team",
        description: "We set up your workspace to match how you work.",
        questions: [{ id: "workspace", type: "short_text", label: "Workspace name" }],
      },
      {
        id: "goals",
        title: "Your goals",
        description: "This picks what you see first.",
        questions: [{ id: "goal", type: "short_text", label: "First goal" }],
      },
    ],
  } as unknown as FormEngineSchema;
  const engine = createEngine(schema, { telemetry: false });
  const view = render(<FormRenderer engine={engine} layout={layout} slots={slots} />);
  const aside = () => view.container.querySelector<HTMLElement>("[data-slot='aside']");
  const next = () => fireEvent.click(screen.getByRole("button", { name: "Next" }));
  return { engine, aside, next, ...view };
}

describe("the split preset", () => {
  it("is a side panel with intro and journey; the body drops its section title", () => {
    expect(layouts.split).toMatchObject({ shell: "split", aside: "both", sections: "hidden" });
    expect(layouts.card.aside).toBe("none");
  });

  it("marks the form so CSS can lay out the two columns", () => {
    const { container } = draw("stepped");
    expect(container.querySelector("form")).toHaveClass("fc-form--split");
    expect(container.querySelector(".fc-split__main")).toContainElement(screen.getByLabelText(/^Workspace/));
  });
});

describe("the side panel", () => {
  it("shows the current section's intro and the journey", () => {
    const { aside } = draw("stepped");
    const panel = within(aside()!);
    expect(panel.getByText("Your team", { selector: ".fc-split__title" })).toBeInTheDocument();
    expect(panel.getByText(/We set up your workspace/)).toBeInTheDocument();
    const steps = panel.getAllByRole("listitem");
    expect(steps.map((s) => s.getAttribute("data-state"))).toEqual(["current", "upcoming"]);
    expect(steps[0]).toHaveAttribute("aria-current", "step");
  });

  it("follows the step", () => {
    const { aside, next } = draw("stepped");
    next();
    const panel = within(aside()!);
    expect(panel.getByText("Your goals", { selector: ".fc-split__title" })).toBeInTheDocument();
    expect(panel.getAllByRole("listitem").map((s) => s.getAttribute("data-state"))).toEqual(["done", "current"]);
  });

  it("shows Part x of y for the phone strip", () => {
    const { aside } = draw("stepped");
    expect(aside()).toHaveTextContent("Part 1 of 2");
  });

  it("works in conversational mode, following the question's section", () => {
    const { aside, next } = draw("conversational");
    next();
    expect(within(aside()!).getByText("Your goals", { selector: ".fc-split__title" })).toBeInTheDocument();
  });

  it("in classic mode lists every section as a link, with no intro", () => {
    const { aside } = draw("classic");
    const links = within(aside()!).getAllByRole("link");
    expect(links.map((l) => l.getAttribute("href")!.replace(/^#fc_[A-Za-z0-9]+_/, "#"))).toEqual(["#fc-section-title-team", "#fc-section-title-goals"]);
    expect(aside()!.querySelector(".fc-split__title")).toBeNull();
  });

  it.each([
    ["intro", true, false],
    ["journey", false, true],
  ] as const)("aside: %s", (aside, hasIntro, hasJourney) => {
    const view = draw("stepped", { ...layouts.split, aside });
    expect(!!view.aside()!.querySelector(".fc-split__title")).toBe(hasIntro);
    expect(!!view.aside()!.querySelector("ol")).toBe(hasJourney);
  });

  it("aside: none draws no panel", () => {
    const { aside } = draw("stepped", { ...layouts.split, aside: "none" });
    expect(aside()).toBeNull();
  });
});

describe("the Aside slot", () => {
  it("replaces the panel, with the same state", () => {
    function Mine({ intro, chapters }: AsideSlotProps) {
      return <div data-testid="mine">{intro?.title} {chapters.current}/{chapters.total}</div>;
    }
    const { aside } = draw("stepped", "split", { Aside: Mine });
    expect(aside()).toBeNull();
    expect(screen.getByTestId("mine")).toHaveTextContent("Your team 1/2");
  });
});

describe("the CSS", () => {
  const css = readFileSync(resolve(__dirname, "../../src/styles/formengine.css"), "utf8");
  it("tints the panel from the theme and narrows to a strip on a phone", () => {
    const rules = css.slice(css.indexOf("layout \"split\""));
    expect(rules).toContain("var(--fc-aside-width");
    expect(rules).toMatch(/@media \(max-width: \d+px\)/);
    expect(rules).not.toMatch(/#[0-9a-f]{3,6}\b/i);
  });
});

describe("buttons on a phone (navigation: responsive)", () => {
  it("split pins them to the bottom on phones only", () => {
    expect(layouts.split.navigation).toBe("responsive");
    const { container } = draw("stepped");
    expect(container.querySelector("form")).toHaveClass("fc-form--sticky-nav-phone");
    expect(screen.getByRole("button", { name: "Next" }).parentElement).toHaveClass("fc-nav--sticky-phone");
    expect(container.querySelector(".fc-nav--sticky")).toBeNull();
  });

  it("works in every display mode, and for any layout that asks", () => {
    for (const mode of ["conversational", "classic"] as const) {
      const { container, unmount } = draw(mode, { ...layouts.card, navigation: "responsive" });
      expect(container.querySelector(".fc-nav--sticky-phone")).not.toBeNull();
      unmount();
    }
  });

  it("the CSS pins the bar under the phone breakpoint only", () => {
    const css = readFileSync(resolve(__dirname, "../../src/styles/formengine.css"), "utf8");
    const phone = css.slice(css.indexOf("navigation: \"responsive\""));
    expect(phone).toMatch(/@media \(max-width: 768px\)[\s\S]*\.fc-nav--sticky-phone[\s\S]*position: fixed/);
    expect(phone).toMatch(/@container \(max-width: 768px\)[\s\S]*\.fc-nav--sticky-phone/);
  });
});

describe("a lean engine's sections whose text has not arrived", () => {
  it("show a shape in the journey, not a blank", async () => {
    const { compile, createFlowEngine } = await import("@squaredr/fieldcraft");
    const schema = {
      id: "lean-split",
      version: "1.0.0",
      title: "L",
      submitAction: { type: "callback" },
      settings: { displayMode: "stepped" },
      sections: [
        { id: "a", title: "First", questions: [{ id: "x", type: "short_text", label: "X" }] },
        { id: "b", title: "Second", questions: [{ id: "y", type: "short_text", label: "Y" }] },
      ],
    } as unknown as FormEngineSchema;
    const { flow, content } = compile(schema);
    const firstOnly = { ...content, sections: { a: content.sections.a }, items: { x: content.items.x } };
    const engine = createFlowEngine({ flow, content: firstOnly }, { telemetry: false });
    const { container } = render(<FormRenderer engine={engine} layout="split" />);
    const steps = container.querySelectorAll(".fc-split__step");
    expect(steps[0]).toHaveTextContent("First");
    expect(steps[1].querySelector(".fc-skeleton")).not.toBeNull();
  });
});
