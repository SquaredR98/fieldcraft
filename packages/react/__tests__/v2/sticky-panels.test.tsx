import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { render } from "@testing-library/react";
import { createEngine, type FormEngineSchema } from "@squaredr/fieldcraft";
import { FormRenderer } from "../../src";

// The split panel's content and the stepper's steps stay in view while a long
// step scrolls beside them; on a phone, where both become a strip, they do not.

const css = readFileSync(resolve(process.cwd(), "src/styles/formengine.css"), "utf8");

function rule(selector: string): string[] {
  const out: string[] = [];
  const re = new RegExp(`(?:^|\\n)\\s*${selector.replace(/[.]/g, "\\.")}\\s*\\{([^}]*)\\}`, "g");
  for (const m of css.matchAll(re)) out.push(m[1]);
  return out;
}

const schema = {
  id: "sticky",
  version: "1.0.0",
  title: "Sticky",
  submitAction: { type: "callback" },
  settings: { displayMode: "stepped", allowDraftSave: false },
  sections: [
    { id: "a", title: "A", description: "First", questions: [{ id: "x", type: "short_text", label: "X" }] },
    { id: "b", title: "B", questions: [{ id: "y", type: "short_text", label: "Y" }] },
  ],
} as unknown as FormEngineSchema;

describe("side panels stay in view", () => {
  it("the split panel's content and the stepper's steps are sticky on wide screens", () => {
    expect(rule(".fc-split__aside-body")[0]).toMatch(/position:\s*sticky/);
    expect(rule(".fc-stepper__panel")[0]).toMatch(/position:\s*sticky/);
  });

  it("and not on phones, where each becomes a strip", () => {
    expect(rule(".fc-split__aside-body").slice(1).every((r) => /position:\s*static/.test(r))).toBe(true);
    expect(rule(".fc-stepper__panel").slice(1).every((r) => /position:\s*static/.test(r))).toBe(true);
  });

  it("the split panel wraps its intro and journey in the sticky body", async () => {
    const { container } = render(
      <FormRenderer engine={createEngine(schema, { telemetry: false })} layout="split" />,
    );
    await new Promise((r) => setTimeout(r, 30));
    const body = container.querySelector(".fc-split__aside-body");
    expect(body?.querySelector(".fc-split__journey")).not.toBeNull();
  });
});
