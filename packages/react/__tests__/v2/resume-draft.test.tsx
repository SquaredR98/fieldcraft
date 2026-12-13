import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { createEngine, type FormEngineSchema } from "@squaredr/fieldcraft";
import { FormRenderer } from "../../src";

// Drafts resume on reload (owner, 2026-12-13): the renderer asks by default,
// or resumes at once with resumeDraft="auto".

const schema = {
  id: "resume",
  version: "1.0.0",
  title: "Resume",
  submitAction: { type: "callback" },
  settings: { displayMode: "stepped" },
  sections: [{ id: "a", title: "A", questions: [{ id: "name", type: "short_text", label: "Name" }] }],
} as unknown as FormEngineSchema;

beforeEach(async () => {
  localStorage.clear();
  const earlier = createEngine(schema, { telemetry: false });
  earlier.setValue("name", "Ada");
  await earlier.saveDraft();
  earlier.destroy();
});

describe("a draft found when the form opens", () => {
  it("asks by default", () => {
    render(<FormRenderer engine={createEngine(schema, { telemetry: false })} />);
    expect(screen.getByRole("button", { name: /Resume/ })).toBeInTheDocument();
  });

  it('resumeDraft="auto" resumes without asking', async () => {
    render(<FormRenderer engine={createEngine(schema, { telemetry: false })} resumeDraft="auto" />);
    expect(screen.queryByRole("button", { name: /Resume/ })).toBeNull();
    await waitFor(() => expect(screen.getByLabelText("Name")).toHaveValue("Ada"));
  });
});
