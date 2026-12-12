import { describe, it, expect } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { LayoutsView } from "./LayoutsView";
import { LAYOUTS } from "./catalog";

const rail = () => within(screen.getByRole("navigation", { name: "Layouts" }));
const open = (name: string) =>
  fireEvent.click(rail().getByRole("button", { name: new RegExp(`^${name}`) }));

describe("the /layouts route", () => {
  it("lists every layout in the rail", () => {
    render(<LayoutsView syncUrl={false} />);
    expect(rail().getAllByRole("button")).toHaveLength(LAYOUTS.length);
  });

  it("runs a built layout on the live renderer, with no wireframe notice", () => {
    const { container } = render(<LayoutsView syncUrl={false} />);
    expect(container.querySelector("form")).not.toBeNull();
    expect(screen.getByLabelText(/^Email/)).toBeInTheDocument();
    expect(screen.queryByText(/Not the renderer/)).toBeNull();
  });

  it("labels a planned layout as a wireframe, drawn from the use case's fields", () => {
    const { container } = render(<LayoutsView syncUrl={false} />);
    open("App shell");

    expect(screen.getByText(/Wireframe of a planned layout \(L3\)/)).toBeInTheDocument();
    expect(container.querySelector("form")).toBeNull();
    // The mobile checkout use case's own fields.
    expect(screen.getByText("Delivery speed")).toBeInTheDocument();
  });

  it("shows what the live form stores, as it changes", async () => {
    render(<LayoutsView syncUrl={false} />);
    open("Spread");
    fireEvent.click(screen.getByRole("tab", { name: "Every field" }));
    const field = await screen.findByLabelText("Short text");
    fireEvent.change(field, { target: { value: "hello" } });

    const panel = screen.getByRole("region", { name: "Stored values" });
    expect(panel).toHaveTextContent('"short_text": "hello"');
  });

  it("runs spread on the live renderer once it is built", () => {
    const { container } = render(<LayoutsView syncUrl={false} />);
    open("Spread");

    expect(container.querySelector("form")).not.toBeNull();
    expect(screen.queryByText(/Not the renderer/)).toBeNull();
  });

  it("switches use case within a layout", () => {
    render(<LayoutsView syncUrl={false} />);
    open("Spread");
    fireEvent.click(screen.getByRole("tab", { name: "Admin settings" }));

    expect(screen.getByRole("tab", { name: "Admin settings" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByText("Organisation name")).toBeInTheDocument();
  });

  it.each(LAYOUTS.filter((l) => l.status === "planned").map((l) => [l.name, l] as const))(
    "%s draws a wireframe for every use case",
    (name, layout) => {
      render(<LayoutsView syncUrl={false} />);
      open(name);
      for (const useCase of layout.useCases) {
        fireEvent.click(screen.getByRole("tab", { name: useCase.title }));
        expect(document.querySelector(".fc-lab-sk"), `${layout.id}/${useCase.id}`).not.toBeNull();
      }
    },
  );
});
