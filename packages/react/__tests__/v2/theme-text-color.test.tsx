import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import { createEngine, type FormEngineSchema, type FormEngineTheme } from "@squaredr/fieldcraft";
import { FormRenderer } from "../../src";

// theme.colors.text is the form's own text colour. Without it, text that sets
// no colour of its own (labels, option text) inherited the host page's, so a
// dark theme on a light page drew dark text on the theme's dark surfaces.

const schema = {
  id: "tc",
  version: "1.0.0",
  title: "TC",
  submitAction: { type: "callback" },
  settings: { displayMode: "classic", allowDraftSave: false },
  sections: [{ id: "s", title: "S", questions: [{ id: "a", type: "short_text", label: "A" }] }],
} as unknown as FormEngineSchema;

function root(theme?: FormEngineTheme) {
  const engine = createEngine(schema, { telemetry: false });
  const { container } = render(
    <div style={{ color: "rgb(1, 2, 3)" }}>
      <FormRenderer engine={engine} theme={theme} />
    </div>,
  );
  return container.firstElementChild!.firstElementChild as HTMLElement;
}

describe("theme.colors.text", () => {
  it("sets the form's text colour, so it does not inherit the page's", () => {
    expect(root({ colors: { text: "#E8ECF4" } }).style.color).toBe("rgb(232, 236, 244)");
  });

  it("leaves the colour to the page when the theme sets none", () => {
    expect(root({ colors: { primary: "#6366F1" } }).style.color).toBe("");
    expect(root().style.color).toBe("");
  });
});
