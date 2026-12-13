import { describe, it, expect } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import type { FormEngineSchema } from "@squaredr/fieldcraft";
import { Form } from "../../src";

// Found by acceptance agent T4 (rerun, 2026-12-13): <Form messages> changed
// only the renderer's text, so a German form still said "This field is
// required". One messages object now covers both: the renderer's keys
// (nav.next…) and the engine's validation keys (required…) never collide.

const schema = {
  id: "fm",
  version: "1.0.0",
  title: "FM",
  submitAction: { type: "callback" },
  settings: { displayMode: "classic" },
  sections: [{ id: "s", title: "S", questions: [{ id: "name", type: "short_text", label: "Name", required: true }] }],
} as unknown as FormEngineSchema;

describe("<Form messages>", () => {
  it("an object translates the renderer and the validation messages", async () => {
    render(<Form schema={schema} telemetry={false} messages={{ "nav.submit": "Absenden", required: "Pflichtfeld" }} />);
    fireEvent.click(screen.getByRole("button", { name: "Absenden" }));
    expect((await screen.findAllByText("Pflichtfeld")).length).toBeGreaterThan(0);
    expect(screen.queryByText("This field is required")).toBeNull();
  });

  it("a function gets both kinds of key", async () => {
    const de: Record<string, string> = { "nav.submit": "Absenden", required: "Pflichtfeld" };
    render(<Form schema={schema} telemetry={false} messages={(key) => de[key]} />);
    fireEvent.click(screen.getByRole("button", { name: "Absenden" }));
    expect((await screen.findAllByText("Pflichtfeld")).length).toBeGreaterThan(0);
  });
});
