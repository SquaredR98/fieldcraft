import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { createEngine, type FormEngineSchema } from "@squaredr/fieldcraft";
import { FormRenderer, preloadFields } from "../../src";
import { __resetLoadedFields, isFieldLoaded } from "../../src/registry/lazy-fields";

// REACT-17: field components load when a form needs them, so a form ships
// only its own fields (and the date libraries only with date fields). A form
// loads every type it names in one batch before it draws; fields already
// loaded render at once.

beforeEach(() => {
  __resetLoadedFields();
});

function schema(types: string[]): FormEngineSchema {
  return {
    id: "lazy",
    version: "1.0.0",
    title: "Lazy",
    submitAction: { type: "callback" },
    settings: { displayMode: "classic" },
    sections: [
      {
        id: "s",
        title: "S",
        questions: types.map((type, i) => ({ id: `q${i}`, type, label: `Field ${i}` })),
      },
    ],
  } as unknown as FormEngineSchema;
}

function draw(types: string[], props = {}) {
  const engine = createEngine(schema(types), { telemetry: false });
  return render(<FormRenderer engine={engine} {...props} />);
}

describe("lazy fields", () => {
  it("nothing is loaded until a form needs it", () => {
    expect(isFieldLoaded("short_text")).toBe(false);
    expect(isFieldLoaded("date")).toBe(false);
  });

  it("a form shows a placeholder, then its fields once loaded", async () => {
    draw(["short_text", "email"]);
    expect(screen.getByRole("status")).toHaveAttribute("aria-busy", "true");
    // A slow load shows the skeleton, which then stays its minimum time.
    await waitFor(() => expect(document.querySelector("form")).not.toHaveAttribute("data-loading"), {
      timeout: 3000,
    });
    expect(screen.getByLabelText("Field 0")).toBeInTheDocument();
    expect(screen.getByLabelText("Field 1")).toBeInTheDocument();
  });

  it("loads only the types the form names", async () => {
    draw(["short_text"]);
    await screen.findByLabelText("Field 0", {}, { timeout: 3000 });
    expect(isFieldLoaded("short_text")).toBe(true);
    expect(isFieldLoaded("date")).toBe(false);
  });

  it("after preloadFields, the form renders at once", async () => {
    await preloadFields(schema(["short_text", "date"]));
    draw(["short_text", "date"]);
    expect(screen.queryByRole("status")).toBeNull();
    expect(screen.getByLabelText("Field 0")).toBeInTheDocument();
  });

  it("preloadFields('all') loads every type", async () => {
    await preloadFields("all");
    expect(isFieldLoaded("signature")).toBe(true);
    expect(isFieldLoaded("date_range")).toBe(true);
  });

  it("a type given through components is never fetched, and renders at once", () => {
    const Mine = vi.fn(() => <p>my field</p>);
    draw(["short_text"], { components: { short_text: Mine } });
    expect(screen.getByText("my field")).toBeInTheDocument();
    expect(isFieldLoaded("short_text")).toBe(false);
  });

  it("an unknown type does not block the form", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    draw(["short_text", "not_a_type"]);
    // A slow load shows the skeleton, which then stays its minimum time (400ms).
    expect(await screen.findByLabelText("Field 0", {}, { timeout: 3000 })).toBeInTheDocument();
  });
});
