import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, act, within } from "@testing-library/react";
import type { Scenario } from "@squaredr/fieldcraft-scenarios";
import { LabView } from "./LabView";

function scenario(id: string, label: string): Scenario {
  return {
    id,
    title: `Title ${id}`,
    schema: {
      id: `schema-${id}`,
      version: "1.0.0",
      title: id,
      submitAction: { type: "callback" },
      settings: { displayMode: "conversational" },
      sections: [{ id: "s", title: "S", questions: [{ id: "q", type: "short_text", label }] }],
    },
    steps: [{ do: "nextQuestion" }],
  };
}

const fixtures = [scenario("alpha", "Alpha question"), scenario("beta", "Beta question")];

afterEach(() => {
  vi.unstubAllGlobals();
});

// Labels also appear in the path map, so look for them in the form itself.
const form = () => within(screen.getByRole("region", { name: "Form" }));

describe("LabView", () => {
  it("lists every scenario by title", () => {
    render(<LabView scenarios={fixtures} />);

    const nav = screen.getByRole("navigation", { name: "Scenarios" });
    expect(nav).toHaveTextContent("Title alpha");
    expect(nav).toHaveTextContent("Title beta");
  });

  it("renders the real form for the selected scenario", () => {
    render(<LabView scenarios={fixtures} />);

    expect(form().getByText("Alpha question")).toBeInTheDocument();
  });

  it("switches the form, marks the scenario current and writes the URL on select", () => {
    render(<LabView scenarios={fixtures} />);

    fireEvent.click(screen.getByRole("button", { name: "Title beta" }));

    expect(form().getByText("Beta question")).toBeInTheDocument();
    expect(form().queryByText("Alpha question")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Title beta" })).toHaveAttribute(
      "aria-current",
      "true",
    );
    expect(window.location.search).toBe("?scenario=beta&step=0");
  });

  it("opens the scenario named in the URL", () => {
    window.history.replaceState(null, "", "/?scenario=beta&step=0");

    render(<LabView scenarios={fixtures} />);

    expect(form().getByText("Beta question")).toBeInTheDocument();
  });

  it("falls back to the first scenario for an unknown id", () => {
    window.history.replaceState(null, "", "/?scenario=missing");

    render(<LabView scenarios={fixtures} />);

    expect(form().getByText("Alpha question")).toBeInTheDocument();
  });

  it("follows the browser's back button", () => {
    render(<LabView scenarios={fixtures} />);
    fireEvent.click(screen.getByRole("button", { name: "Title beta" }));

    act(() => {
      window.history.replaceState(null, "", "/?scenario=alpha&step=0");
      window.dispatchEvent(new PopStateEvent("popstate"));
    });

    expect(form().getByText("Alpha question")).toBeInTheDocument();
  });

  it("makes no network calls", () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);

    render(<LabView scenarios={fixtures} />);
    fireEvent.click(screen.getByRole("button", { name: "Title beta" }));

    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
