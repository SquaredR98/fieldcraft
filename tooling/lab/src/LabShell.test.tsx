import { describe, it, expect, afterEach } from "vitest";
import { render, screen, within } from "@testing-library/react";
import type { Scenario, Step } from "@squaredr/fieldcraft-scenarios";
import { LabView } from "./LabView";

// The Lab's frame: a header with the pass count and a Present link, the
// scenario list grouped by prefix with a pass/fail mark, the lean loading
// panel under the form, and the colour scheme the system asks for.

function scenario(id: string, title: string, steps: Step[] = [{ do: "nextQuestion" }]): Scenario {
  return {
    id,
    title,
    schema: {
      id: `schema-${id}`,
      version: "1.0.0",
      title: id,
      submitAction: { type: "callback" },
      settings: { displayMode: "conversational" },
      sections: [{ id: "s", title: "S", questions: [{ id: "q", type: "short_text", label: id }] }],
    },
    steps,
  } as Scenario;
}

// One question, so nextQuestion returns false: expecting true makes it fail.
const failing = scenario("broken", "Jumps · broken", [
  { do: "nextQuestion", expect: { returns: true } },
]);
const fixtures = [scenario("basics", "Basics"), scenario("one", "Jumps · one"), failing];

const realMatchMedia = window.matchMedia;
afterEach(() => {
  window.matchMedia = realMatchMedia;
});

describe("header", () => {
  it("says how many scenarios pass", () => {
    render(<LabView scenarios={fixtures} />);

    expect(screen.getByText("2 of 3 scenarios pass")).toBeInTheDocument();
  });

  it("links to Present mode for the scenario on stage", () => {
    render(<LabView scenarios={fixtures} />);

    const link = screen.getByRole("link", { name: "Present" });
    expect(link.getAttribute("href")).toBe("?present=1&scenario=basics&step=0");
  });
});

describe("scenario list", () => {
  it("groups scenarios by the prefix of their title, keeping full titles as names", () => {
    render(<LabView scenarios={fixtures} />);
    const nav = within(screen.getByRole("navigation", { name: "Scenarios" }));

    expect(nav.getByRole("heading", { name: "Jumps" })).toBeInTheDocument();
    expect(nav.getByRole("button", { name: "Jumps · one" })).toHaveTextContent(/^one$/);
  });

  it("marks each scenario as passing or failing", () => {
    render(<LabView scenarios={fixtures} />);
    const nav = within(screen.getByRole("navigation", { name: "Scenarios" }));

    expect(nav.getByRole("button", { name: "Jumps · broken" })).toHaveAttribute(
      "data-status",
      "failed",
    );
    expect(nav.getByRole("button", { name: "Jumps · one" })).toHaveAttribute(
      "data-status",
      "passed",
    );
  });
});

describe("stage and scheme", () => {
  it("shows the lean loading panel under the form", () => {
    render(<LabView scenarios={fixtures} />);

    expect(screen.getByRole("region", { name: "Lean loading" })).toBeInTheDocument();
  });

  it("follows a dark system colour scheme", () => {
    window.matchMedia = ((query: string) => ({
      ...realMatchMedia(query),
      matches: query === "(prefers-color-scheme: dark)",
    })) as typeof window.matchMedia;

    const { container } = render(<LabView scenarios={fixtures} />);

    expect(container.firstElementChild).toHaveAttribute("data-scheme", "dark");
  });
});
