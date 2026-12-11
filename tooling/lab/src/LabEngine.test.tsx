import { describe, it, expect } from "vitest";
import { render, screen, within } from "@testing-library/react";
import type { Scenario } from "@squaredr/fieldcraft-scenarios";
import { LabView } from "./LabView";

// The form on stage is the 1.x React renderer, but the Lab points its engine
// import at @squaredr/fieldcraft (vite.config.ts), so what you see runs the
// 2.0 engine. A stepped form proves it: only 2.0 records a stepped footprint.

const stepped = {
  id: "engine-check",
  title: "Engine check",
  schema: {
    id: "engine-check",
    version: "1.0.0",
    title: "Engine check",
    submitAction: { type: "callback" },
    settings: { displayMode: "stepped" },
    sections: [
      { id: "s1", title: "One", questions: [{ id: "a", type: "short_text", label: "A" }] },
      { id: "s2", title: "Two", questions: [{ id: "b", type: "short_text", label: "B" }] },
    ],
  },
  steps: [{ do: "nextSection" }],
} as unknown as Scenario;

describe("the engine behind the form", () => {
  it("is the 2.0 engine", () => {
    render(<LabView scenarios={[stepped]} syncUrl={false} />);
    const inspector = within(screen.getByRole("region", { name: "Engine state" }));

    expect(
      inspector.getByText('["s1"]', { selector: '[data-key="footprint"]' }),
    ).toBeInTheDocument();
  });

  it("marks a 2.0-only scenario as passing", () => {
    render(<LabView scenarios={[stepped]} syncUrl={false} />);

    expect(screen.getByText("1 of 1 scenarios pass")).toBeInTheDocument();
  });
});
