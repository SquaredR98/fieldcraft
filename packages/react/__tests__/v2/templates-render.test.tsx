import { describe, it, expect, vi, afterEach } from "vitest";
import { render, cleanup } from "@testing-library/react";
import { createEngine, type FormEngineSchema } from "@squaredr/fieldcraft";
import { allTemplates } from "@squaredr/fieldcraft/templates";
import { FormRenderer } from "../../src";

// The templates ship in @squaredr/fieldcraft/templates (2.0). Each one must
// draw in the 2.0 renderer, in every display mode, with no field crashing
// and no type left without a component.

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const MODES = ["classic", "stepped", "conversational"] as const;

describe.each(allTemplates.map((t) => [t.meta.id, t] as const))("template %s", (_, template) => {
  it.each(MODES)("draws in %s mode", (mode) => {
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    const unsupported = vi.fn();
    const schema = {
      ...template.schema,
      settings: { ...template.schema.settings, displayMode: mode },
    } as FormEngineSchema;
    const engine = createEngine(schema, { telemetry: false });
    const { container } = render(<FormRenderer engine={engine} onUnsupportedField={unsupported} />);
    expect(container.querySelector("form")).not.toBeNull();
    expect(container.querySelector("[data-slot='field']")).not.toBeNull();
    expect(unsupported).not.toHaveBeenCalled();
    expect(errors.mock.calls.filter((c) => String(c[0]).includes("crashed"))).toEqual([]);
  });
});
