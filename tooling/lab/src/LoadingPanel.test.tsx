import { describe, it, expect } from "vitest";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { Scenario } from "@squaredr/fieldcraft-scenarios";
import { LoadingPanel } from "./components/LoadingPanel";

const scenario = {
  id: "panel",
  title: "Panel",
  schema: {
    id: "panel",
    version: "1.0.0",
    title: "Panel",
    submitAction: { type: "callback" },
    settings: { displayMode: "conversational" },
    sections: [
      {
        id: "s1",
        title: "One",
        questions: [
          { id: "a", type: "short_text", label: "A" },
          { id: "b", type: "short_text", label: "B" },
        ],
      },
      { id: "s2", title: "Two", questions: [{ id: "c", type: "short_text", label: "C" }] },
    ],
  },
  steps: [{ do: "setValue", field: "a", value: "x" }, { do: "nextQuestion" }],
} as unknown as Scenario;

const instant = () => Promise.resolve();
const settle = () => act(() => new Promise((resolve) => setTimeout(resolve, 0)));
const panel = () => within(screen.getByRole("region", { name: "Lean loading" }));
const chip = (id: string) => panel().getByText(id, { selector: "[data-state]" });

function show(applied = 0, network: "instant" | "offline" = "instant") {
  return render(
    <LoadingPanel
      scenario={scenario}
      applied={applied}
      runKey={0}
      initialNetwork={network}
      wait={instant}
      retryDelayMs={0}
    />,
  );
}

describe("LoadingPanel", () => {
  it("maps what the lean engine fetched, and what it did not", async () => {
    show();
    await settle();

    expect(chip("a")).toHaveAttribute("data-state", "loaded");
    expect(chip("a")).toHaveAttribute("data-current", "true");
    expect(chip("b")).toHaveAttribute("data-candidate", "true");
    expect(chip("c")).toHaveAttribute("data-state", "none");
    expect(panel().getByText("3 of 5 ids")).toBeInTheDocument();
  });

  it("lists each request with the ids it asked for", async () => {
    show();
    await settle();

    const rows = panel().getAllByRole("listitem", { name: /^Request/ });
    expect(rows).toHaveLength(1);
    expect(rows[0]).toHaveTextContent("s1 · a · b");
  });

  it("follows the scenario's steps", async () => {
    const view = show(0);
    await settle();

    view.rerender(
      <LoadingPanel
        scenario={scenario}
        applied={2}
        runKey={0}
        initialNetwork="instant"
        wait={instant}
        retryDelayMs={0}
      />,
    );
    await settle();

    expect(chip("b")).toHaveAttribute("data-current", "true");
    expect(chip("c")).toHaveAttribute("data-state", "loaded");
  });

  it("offline, shows the failure and retries on request", async () => {
    show(0, "offline");
    await waitFor(() => expect(panel().getByText("error")).toBeInTheDocument());
    const before = panel().getAllByRole("listitem", { name: /^Request/ }).length;

    fireEvent.click(panel().getByRole("button", { name: "Retry" }));
    await settle();

    expect(panel().getAllByRole("listitem", { name: /^Request/ }).length).toBeGreaterThan(before);
  });

  it("switching the network starts a fresh run", async () => {
    show(0, "offline");
    await settle();

    fireEvent.click(panel().getByRole("radio", { name: "Instant" }));
    await settle();

    expect(panel().getByRole("radio", { name: "Instant" })).toBeChecked();
    expect(chip("a")).toHaveAttribute("data-state", "loaded");
    expect(panel().getAllByRole("listitem", { name: /^Request/ })).toHaveLength(1);
  });
});
