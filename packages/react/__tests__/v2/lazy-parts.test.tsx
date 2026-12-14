import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { createEngine, type FormEngineSchema } from "@squaredr/fieldcraft";
import { FormRenderer, preloadFields } from "../../src";
import { __resetLoadedFields } from "../../src/registry/lazy-fields";
import { __resetLoadedParts, isPartLoaded, type PartName } from "../../src/registry/lazy-parts";

// Size pass (owner, 2026-12-13): the renderer's pieces only some forms use
// (stepper rail, split panel, chapter header, review step, conversational
// renderer, skeleton shapes) load with the fields, so a card form never
// downloads them. Fields stay preloaded here (vitest.setup.ts); parts start cold.

const ALL: PartName[] = ["conversational", "stepper", "split", "chapters", "review", "skeleton"];

beforeEach(() => {
  __resetLoadedParts();
});

function schema(displayMode = "stepped", review = false): FormEngineSchema {
  return {
    id: "parts",
    version: "1.0.0",
    title: "Parts",
    submitAction: { type: "callback" },
    settings: { displayMode, review },
    sections: [
      { id: "a", title: "First", questions: [{ id: "name", type: "short_text", label: "Name" }] },
      { id: "b", title: "Second", questions: [{ id: "note", type: "long_text", label: "Note" }] },
    ],
  } as unknown as FormEngineSchema;
}

function draw(s: FormEngineSchema, props = {}) {
  const engine = createEngine(s, { telemetry: false });
  return render(<FormRenderer engine={engine} {...props} />);
}

const loadedParts = () => ALL.filter(isPartLoaded);

describe("the renderer's own pieces", () => {
  it("a card form in stepped mode draws at once and loads none of them", () => {
    draw(schema());
    expect(screen.getByLabelText("Name")).toBeInTheDocument();
    expect(loadedParts()).toEqual([]);
  });

  it("the stepper draws nothing until its rail is in, then rail and step together", async () => {
    const { container } = draw(schema(), { layout: "stepper" });
    expect(screen.queryByLabelText("Name")).toBeNull();
    await screen.findByLabelText("Name");
    expect(container.querySelector("[data-slot='stepper']")).not.toBeNull();
    expect(loadedParts()).toEqual(["stepper"]);
  });

  it("each layout and mode loads only its own", async () => {
    draw(schema("conversational"));
    await screen.findByLabelText("Name");
    expect(loadedParts()).toEqual(["conversational"]);

    __resetLoadedParts();
    draw(schema("stepped"), { layout: "split" });
    await waitFor(() => expect(isPartLoaded("split")).toBe(true));
    expect(loadedParts()).toEqual(["split"]);

    __resetLoadedParts();
    draw(schema("conversational"), { layout: "focus" });
    await waitFor(() => expect(isPartLoaded("chapters")).toBe(true));
    expect(loadedParts().sort()).toEqual(["chapters", "conversational"]);
  });

  it("the review step loads with the form when the schema turns it on", async () => {
    draw(schema("stepped", true));
    await waitFor(() => expect(isPartLoaded("review")).toBe(true));
  });

  it("the skeleton shapes load only while fields are loading", async () => {
    __resetLoadedFields();
    draw(schema());
    await waitFor(() => expect(isPartLoaded("skeleton")).toBe(true));
    await screen.findByLabelText("Name", {}, { timeout: 3000 });
  });

  it("preloadFields with the layout draws a stepper form at once", async () => {
    await preloadFields(schema(), { layout: "stepper" });
    const { container } = draw(schema(), { layout: "stepper" });
    expect(container.querySelector("[data-slot='stepper']")).not.toBeNull();
    expect(screen.getByLabelText("Name")).toBeInTheDocument();
  });

  it("preloadFields('all') loads every piece", async () => {
    await preloadFields("all");
    expect(loadedParts()).toEqual(ALL);
  });
});
