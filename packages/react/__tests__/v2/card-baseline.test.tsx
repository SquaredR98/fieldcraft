import { describe, it, expect } from "vitest";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { act, render } from "@testing-library/react";
import { createEngine, type FormEngineSchema } from "@squaredr/fieldcraft";
import { FormRenderer } from "../../src/components/FormEngineRenderer";

// L1's promise: the `card` layout reproduces 1.x exactly. The baselines in
// card-baseline/ were taken from the renderer BEFORE the layout model existed,
// so any change to the default output fails here. Rewrite them only on purpose:
// UPDATE_BASELINE=1 npx vitest run __tests__/v2/card-baseline.test.tsx
// Deliberate change: section cards gained a hairline border (owner, 2026-12-12).
// Deliberate change: buttons pinned to the bottom on phones (owner, 2026-12-13).
// (Plain files rather than toMatchSnapshot, which throws in this package's setup.)

const DIR = resolve(process.cwd(), "__tests__/v2/card-baseline");

function expectBaseline(name: string, html: string) {
  const file = resolve(DIR, `${name}.html`);
  if (process.env.UPDATE_BASELINE === "1") {
    mkdirSync(DIR, { recursive: true });
    writeFileSync(file, html + "\n");
    return;
  }
  expect(existsSync(file), `no baseline ${name}.html; record it with UPDATE_BASELINE=1`).toBe(true);
  // Git may check the file out with CRLF line endings; the HTML is the same.
  expect(html + "\n").toBe(readFileSync(file, "utf8").replace(/\r\n/g, "\n"));
}

function schema(displayMode: string): FormEngineSchema {
  return {
    id: `baseline-${displayMode}`,
    version: "1.0.0",
    title: "Baseline",
    submitAction: { type: "callback" },
    settings: { displayMode },
    sections: [
      {
        id: "about",
        title: "About you",
        description: "A few details.",
        questions: [
          { id: "name", type: "short_text", label: "Your name", required: true, helpText: "As on your ID" },
          { id: "note", type: "info_block", label: "Note", config: { type: "info_block", content: "Kept private." } },
          { id: "plan", type: "single_select", label: "Plan", options: [{ value: "a", label: "A" }, { value: "b", label: "B" }] },
        ],
      },
      {
        id: "more",
        title: "More",
        questions: [{ id: "notes", type: "long_text", label: "Anything else?" }],
      },
    ],
  } as unknown as FormEngineSchema;
}

function draw(displayMode: string) {
  const engine = createEngine(schema(displayMode), { telemetry: false });
  const view = render(<FormRenderer engine={engine} />);
  // Each form's DOM-id prefix depends on React's id counter; the baseline is the markup without it.
  return { engine, html: () => view.container.innerHTML.replace(/fc_[A-Za-z0-9]+_/g, "") };
}

describe("card baseline (1.x output, frozen)", () => {
  it.each(["classic", "stepped", "conversational"])("%s: first screen", (mode) => {
    expectBaseline(`${mode}-first`, draw(mode).html());
  });

  it("stepped: a blocked Next shows the errors", () => {
    const { engine, html } = draw("stepped");
    act(() => {
      engine.nextSection();
    });
    expectBaseline("stepped-blocked", html());
  });

  it("stepped: the second step", () => {
    const { engine, html } = draw("stepped");
    act(() => {
      engine.setValue("name", "Ada");
      engine.nextSection();
    });
    expectBaseline("stepped-second", html());
  });

  it("classic: a failed submit shows the summary and field errors", async () => {
    const { engine, html } = draw("classic");
    await act(async () => {
      await engine.submit();
    });
    expectBaseline("classic-failed-submit", html());
  });

  it("conversational: the second question", () => {
    const { engine, html } = draw("conversational");
    act(() => {
      engine.setValue("name", "Ada");
      engine.nextQuestion();
    });
    expectBaseline("conversational-second", html());
  });
});
