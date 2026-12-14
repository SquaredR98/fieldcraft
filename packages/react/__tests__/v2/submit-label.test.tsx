import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { createEngine, type FormEngineSchema } from "@squaredr/fieldcraft";
import { FormRenderer } from "../../src";

// settings.submitButton.label names the Submit button in every display mode,
// not only in stepped mode; a submitLabel prop still wins over it.

type Mode = "classic" | "stepped" | "conversational";

function form(displayMode: Mode, submitLabel?: string) {
  const schema = {
    id: "send",
    version: "1.0.0",
    title: "Send",
    submitAction: { type: "callback" },
    settings: { displayMode, allowDraftSave: false, submitButton: { label: "Send" } },
    sections: [
      { id: "s", title: "S", questions: [{ id: "name", type: "short_text", label: "Name" }] },
    ],
  } as unknown as FormEngineSchema;
  const engine = createEngine(schema, { telemetry: false });
  render(<FormRenderer engine={engine} submitLabel={submitLabel} />);
}

describe("the schema's submit button label", () => {
  it.each<Mode>(["classic", "stepped", "conversational"])("names the button in %s mode", async (mode) => {
    form(mode);
    expect(await screen.findByRole("button", { name: "Send" })).toBeInTheDocument();
  });

  it.each<Mode>(["classic", "stepped", "conversational"])("gives way to the submitLabel prop in %s mode", async (mode) => {
    form(mode, "Apply");
    expect(await screen.findByRole("button", { name: "Apply" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Send" })).toBeNull();
  });
});
