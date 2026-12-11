import { describe, it, expect, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { FormEngineSchema } from "@squaredr/fieldcraft";
import { LoadingPanel } from "./components/LoadingPanel";
import { createLoadRun, type LoadRun, type Network } from "./loading";

// The panel chooses what runs the form, and reports the lean engine's
// fetching. It describes the very run the form is drawn from.

const schema = {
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
} as unknown as FormEngineSchema;

const instant = () => Promise.resolve();
const settle = () => act(() => new Promise((resolve) => setTimeout(resolve, 0)));
const panel = () => within(screen.getByRole("region", { name: "Lean loading" }));
const chip = (id: string) => panel().getByText(id, { selector: "[data-state]" });

function runOn(network: Network): LoadRun {
  return createLoadRun(schema, { network, wait: instant, retryDelayMs: 0 });
}

describe("LoadingPanel", () => {
  it("with the full schema, says so and reports nothing", () => {
    render(<LoadingPanel run={null} mode="full" onMode={() => {}} />);

    expect(panel().getByText(/runs the full schema/)).toBeInTheDocument();
    expect(panel().queryByRole("list", { name: "Legend" })).not.toBeInTheDocument();
  });

  it("maps what the lean engine fetched, and what it did not", async () => {
    render(<LoadingPanel run={runOn("instant")} mode="instant" onMode={() => {}} />);
    await settle();

    expect(chip("a")).toHaveAttribute("data-state", "loaded");
    expect(chip("a")).toHaveAttribute("data-current", "true");
    expect(chip("b")).toHaveAttribute("data-candidate", "true");
    expect(chip("c")).toHaveAttribute("data-state", "none");
    expect(panel().getByText("3 of 5 ids")).toBeInTheDocument();
  });

  it("lists each request with the ids it asked for", async () => {
    render(<LoadingPanel run={runOn("instant")} mode="instant" onMode={() => {}} />);
    await settle();

    const rows = panel().getAllByRole("listitem", { name: /^Request/ });
    expect(rows).toHaveLength(1);
    expect(rows[0]).toHaveTextContent("s1 · a · b");
  });

  it("offline, shows the failure and retries on request", async () => {
    render(<LoadingPanel run={runOn("offline")} mode="offline" onMode={() => {}} />);
    await waitFor(() => expect(panel().getByText("error")).toBeInTheDocument());
    const before = panel().getAllByRole("listitem", { name: /^Request/ }).length;

    fireEvent.click(panel().getByRole("button", { name: "Retry" }));
    await settle();

    expect(panel().getAllByRole("listitem", { name: /^Request/ }).length).toBeGreaterThan(before);
  });

  it("picking what runs the form asks the Lab to switch", () => {
    const onMode = vi.fn();
    render(<LoadingPanel run={null} mode="full" onMode={onMode} />);

    fireEvent.click(panel().getByRole("radio", { name: "Slow" }));

    expect(onMode).toHaveBeenCalledWith("slow");
  });
});
