import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { createEngine, type FormEngineSchema } from "@squaredr/fieldcraft";
import { FormDialog, FormRenderer } from "../../src";
import { __resetLoadedFields } from "../../src/registry/lazy-fields";

// Found by the acceptance kit (2026-12-13): fields load on demand, so when a
// FormDialog opens before they arrive, focus fell back to the dialog and
// stayed there. It now moves to the first field when it appears, unless the
// respondent has already moved it.

beforeEach(() => {
  __resetLoadedFields();
});

const schema = {
  id: "dlg",
  version: "1.0.0",
  title: "Quick add",
  submitAction: { type: "callback" },
  settings: { displayMode: "stepped" },
  sections: [{ id: "a", title: "Contact", questions: [{ id: "name", type: "short_text", label: "Name" }] }],
} as unknown as FormEngineSchema;

describe("FormDialog with fields still loading", () => {
  it("moves focus to the first field once it arrives", async () => {
    render(
      <FormDialog open onOpenChange={() => {}} title="Quick add">
        <FormRenderer engine={createEngine(schema, { telemetry: false })} layout="dialog" />
      </FormDialog>,
    );
    expect(document.activeElement).toBe(screen.getByRole("dialog"));
    const field = await screen.findByLabelText("Name", {}, { timeout: 3000 });
    await waitFor(() => expect(document.activeElement).toBe(field));
  });

  it("leaves focus alone if the respondent moved it meanwhile", async () => {
    render(
      <FormDialog open onOpenChange={() => {}} title="Quick add">
        <FormRenderer engine={createEngine(schema, { telemetry: false })} layout="dialog" />
      </FormDialog>,
    );
    screen.getByRole("button", { name: "Close" }).focus();
    await screen.findByLabelText("Name", {}, { timeout: 3000 });
    await new Promise((r) => setTimeout(r, 50));
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Close" }));
  });
});
