import { describe, it, expect } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { createEngine, type FormEngineSchema } from "@squaredr/fieldcraft";
import { FormRenderer, layouts } from "../../src";

// L6 embed: a form inside someone else's page. No card, no progress, and no
// landmarks of its own: the host page frames it.

function draw(displayMode = "stepped") {
  const schema = {
    id: "embed",
    version: "1.0.0",
    title: "Contact",
    submitAction: { type: "callback" },
    settings: { displayMode },
    sections: [
      { id: "a", title: "About you", questions: [{ id: "name", type: "short_text", label: "Name" }] },
      { id: "b", title: "Message", questions: [{ id: "msg", type: "long_text", label: "Message" }] },
    ],
  } as unknown as FormEngineSchema;
  const engine = createEngine(schema, { telemetry: false });
  return { engine, ...render(<FormRenderer engine={engine} layout="embed" />) };
}

describe("the embed preset", () => {
  it("has no frame of its own", () => {
    expect(layouts.embed).toMatchObject({ shell: "embed", progress: "none", header: "none", navigation: "inline" });
  });

  it("adds no section landmarks and no card", () => {
    const { container } = draw();
    expect(container.querySelector("section")).toBeNull();
    expect(screen.queryAllByRole("region")).toHaveLength(0);
    expect(container.querySelector(".bg-card")).toBeNull();
    expect(screen.queryByRole("progressbar")).toBeNull();
  });

  it("keeps the section title as text and works as a form", () => {
    const { engine } = draw();
    expect(screen.getByText("About you")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(engine.getState().currentSectionId).toBe("b");
  });

  it("works in classic mode too", () => {
    const { container } = draw("classic");
    expect(container.querySelector("section")).toBeNull();
    expect(screen.getByLabelText(/^Message/)).toBeInTheDocument();
  });
});
