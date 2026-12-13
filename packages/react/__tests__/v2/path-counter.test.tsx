import { describe, it, expect } from "vitest";
import { act, render, screen } from "@testing-library/react";
import { createEngine, type FormEngineSchema } from "@squaredr/fieldcraft";
import { FormRenderer } from "../../src";

// The counter on screen follows the respondent's path: after a jump past a
// section it reads "Step 2 of 2", not "Step 3 of 3".

const when = (field: string, value: string) => ({ field, operator: "eq", value });
const text = (id: string) => ({ id, type: "short_text", label: id });

function draw(displayMode: string) {
  const schema = {
    id: "pc",
    version: "1.0.0",
    title: "Path counter",
    submitAction: { type: "callback" },
    settings: { displayMode },
    sections: [
      { id: "a", title: "A", questions: [text("skip")], onExit: { rules: [{ condition: when("skip", "yes"), jumpTo: "c" }] } },
      { id: "b", title: "B", questions: [text("b1"), text("b2")] },
      { id: "c", title: "C", questions: [text("c1")] },
    ],
  } as unknown as FormEngineSchema;
  const engine = createEngine(schema, { telemetry: false });
  render(<FormRenderer engine={engine} />);
  return engine;
}

describe("the step counter on screen", () => {
  it("stepped: Step 2 of 2 after the jump", () => {
    const engine = draw("stepped");
    act(() => engine.setValue("skip", "yes"));
    act(() => void engine.nextSection());
    expect(document.body).toHaveTextContent(/2 \/ 2/);
    expect(document.body).not.toHaveTextContent(/\/ 3/);
  });

  it("conversational: 2 of 2 after the jump", () => {
    const engine = draw("conversational");
    act(() => engine.setValue("skip", "yes"));
    act(() => void engine.nextQuestion());
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "100");
    expect(document.body).toHaveTextContent(/2 (of|\/) 2/);
  });
});
