import { describe, it, expect } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { PlaygroundView } from "@/components/playground/PlaygroundView";
import { checkout } from "@/lib/playground/showcase";

const form = () => screen.getByRole("region", { name: "Form" });
const tab = (name: string) => fireEvent.click(screen.getByRole("tab", { name }));
const panel = () => within(screen.getByRole("tabpanel"));

function openLink(step: string) {
  fireEvent.change(panel().getByLabelText("Open a link to a step"), { target: { value: step } });
  fireEvent.click(panel().getByRole("button", { name: "Open" }));
}

describe("the Engine tab", () => {
  it("runs the form on the lean engine and shows what it fetched", async () => {
    render(<PlaygroundView scenarios={[checkout]} />);
    tab("Engine");
    expect(panel().getByText(/runs the full schema/)).toBeInTheDocument();

    fireEvent.change(panel().getByLabelText("Engine"), { target: { value: "instant" } });
    await waitFor(() => expect(within(form()).getByLabelText(/^Full name/)).toBeInTheDocument());
    const loading = within(screen.getByRole("region", { name: "Lean loading" }));
    expect(loading.getByText("ready")).toBeInTheDocument();
    expect(loading.getByRole("listitem", { name: "Request 1" })).toBeInTheDocument();
  });

  it("a step link goes through the engine's guard, and the log says it came from the URL", () => {
    render(<PlaygroundView scenarios={[checkout]} />);
    fireEvent.change(within(form()).getByLabelText(/^Full name/), { target: { value: "Priya" } });
    fireEvent.click(within(form()).getByRole("button", { name: "Next" }));

    tab("Engine");
    openLink("review");
    expect(panel().getByRole("status")).toHaveTextContent("Refused “review”");

    openLink("about");
    expect(panel().getByRole("status")).toHaveTextContent("Opened “about”");

    tab("Log");
    const first = panel().getAllByRole("listitem")[0];
    expect(first).toHaveAttribute("data-source", "url");
    expect(first).toHaveTextContent("?step=about");
  });
});
