import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { createEngine, type FormEngineSchema } from "@squaredr/fieldcraft";
import { FormRenderer } from "../../src";

// An info block is static text drawn with its step. role="alert" made screen
// readers interrupt with it, as if something had just gone wrong, every time
// the step appeared; every variant is a note.

const blocks = ["info", "warning", "error", "success"].map((variant) => ({
  id: `b-${variant}`,
  type: "info_block",
  label: `${variant} block`,
  config: { type: "info_block", variant, content: `About ${variant}` },
}));

describe("info blocks", () => {
  it("are notes in every variant, never alerts", () => {
    const schema = {
      id: "ib",
      version: "1.0.0",
      title: "Info",
      submitAction: { type: "callback" },
      settings: { displayMode: "classic" },
      sections: [{ id: "s", title: "S", questions: blocks }],
    } as unknown as FormEngineSchema;
    render(<FormRenderer engine={createEngine(schema, { telemetry: false })} />);
    expect(screen.queryAllByRole("alert")).toHaveLength(0);
    for (const b of blocks) expect(screen.getByRole("note", { name: b.label })).toBeInTheDocument();
  });
});
