import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { render } from "@testing-library/react";
import { createEngine, type FormEngineSchema } from "@squaredr/fieldcraft";
import { FormRenderer } from "../../src";
import { themeToCssVars } from "../../src/theme/theme-to-css-vars";

// theme.colors.inputBackground was emitted as --input-background and read by
// nothing: inputs, textareas and select triggers were hard-coded transparent.
// They now read it, falling back to transparent, so a form without the
// setting looks as before.

const FILLED = "bg-[var(--input-background,transparent)]";

const schema = {
  id: "ib",
  version: "1.0.0",
  title: "IB",
  submitAction: { type: "callback" },
  settings: { displayMode: "classic" },
  sections: [
    {
      id: "s",
      title: "S",
      questions: [
        { id: "a", type: "short_text", label: "A" },
        { id: "b", type: "long_text", label: "B" },
        { id: "c", type: "dropdown", label: "C", options: [{ value: "x", label: "X" }] },
      ],
    },
  ],
} as unknown as FormEngineSchema;

describe("theme.colors.inputBackground", () => {
  it("is emitted as --input-background", () => {
    const vars = themeToCssVars({ colors: { inputBackground: "#fff" } }) as Record<string, string>;
    expect(vars["--input-background"]).toBe("#fff");
  });

  it.each([
    ["input", '[data-slot="input"]'],
    ["textarea", '[data-slot="textarea"]'],
    ["select trigger", '[data-slot="select-trigger"]'],
  ])("the %s reads it, and is no longer hard-coded transparent", (_, selector) => {
    const engine = createEngine(schema, { telemetry: false });
    const { container } = render(<FormRenderer engine={engine} />);
    const el = container.querySelector(selector)!;

    expect(el).not.toBeNull();
    expect(el.className).toContain(FILLED);
    expect(el.className).not.toMatch(/(^|\s)bg-transparent(\s|$)/);
  });

  it("the source of every input-like control uses it", () => {
    for (const file of ["input", "textarea", "select"]) {
      const source = readFileSync(resolve(process.cwd(), `src/components/ui/${file}.tsx`), "utf8");
      expect(source, file).toContain(FILLED);
    }
  });
});
