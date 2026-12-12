import { describe, it, expect } from "vitest";
import { fireEvent, screen, within } from "@testing-library/react";
import { LAYOUTS } from "@/lib/playground/layout-catalog";
import { openLayout } from "./harness";

const layout = (id: string) => LAYOUTS.find((l) => l.id === id)!;
const caseOf = (layoutId: string, title: string) =>
  layout(layoutId).useCases.find((u) => u.title === title)!.id;
const rail = () => within(screen.getByRole("navigation", { name: "Layouts" }));
const tabs = () => within(screen.getByRole("navigation", { name: "Use cases" }));
const first = LAYOUTS[0];

describe("the Layouts view", () => {
  it("lists every layout, each a link to its own page", () => {
    openLayout(first.id, first.useCases[0].id);
    const links = rail().getAllByRole("link");
    expect(links).toHaveLength(LAYOUTS.length);
    expect(links[1]).toHaveAttribute("href", `/playground/layouts/${LAYOUTS[1].id}`);
    expect(links[0]).toHaveAttribute("aria-current", "page");
  });

  it("is a view of the playground, beside Studio and Present", () => {
    openLayout(first.id, first.useCases[0].id);
    expect(screen.getByRole("link", { name: "Layouts" })).toHaveAttribute("aria-current", "page");
  });

  it("runs a built layout on the live renderer, with no wireframe notice", () => {
    const { container } = openLayout(first.id, first.useCases[0].id);
    expect(container.querySelector("form")).not.toBeNull();
    expect(screen.getByLabelText(/^Email/)).toBeInTheDocument();
    expect(screen.queryByText(/Not the renderer/)).toBeNull();
  });

  it("runs focus live: chapter header, lettered choices", () => {
    openLayout("focus", layout("focus").useCases[0].id);
    expect(document.querySelector("[data-slot='form-header']")).toHaveTextContent("Part 1 of 3 · About you");
    expect(document.querySelector("[data-slot='choice-key']")).toHaveTextContent("A");
  });

  it("labels a planned layout as a wireframe, drawn from the use case's fields", () => {
    const { container } = openLayout("split", layout("split").useCases[0].id);
    expect(screen.getByText(/Wireframe of a planned layout \(L5\)/)).toBeInTheDocument();
    expect(container.querySelector("form")).toBeNull();
    expect(screen.getByText("Workspace name")).toBeInTheDocument();
  });

  it("shows what the live form stores, as it changes", async () => {
    openLayout("spread", caseOf("spread", "Every field"));
    const field = await screen.findByLabelText("Short text");
    fireEvent.change(field, { target: { value: "hello" } });
    expect(screen.getByRole("region", { name: "Stored values" })).toHaveTextContent('"short_text": "hello"');
  });

  it("each use case is a link; the open one is marked", () => {
    openLayout("spread", caseOf("spread", "Admin settings"));
    const admin = tabs().getByRole("link", { name: "Admin settings" });
    expect(admin).toHaveAttribute("aria-current", "page");
    expect(admin).toHaveAttribute("href", `/playground/layouts/spread/${caseOf("spread", "Admin settings")}`);
    expect(screen.getByText("Organisation name")).toBeInTheDocument();
  });

  it.each(
    LAYOUTS.filter((l) => l.status === "planned").flatMap((l) =>
      l.useCases.map((u) => [`${l.id}/${u.id}`, l.id, u.id] as const),
    ),
  )("%s draws a wireframe", (_, layoutId, caseId) => {
    openLayout(layoutId, caseId);
    expect(document.querySelector(".fc-pg-sk")).not.toBeNull();
  });
});
