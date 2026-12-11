import { describe, it, expect } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { Scenario } from "@squaredr/fieldcraft-scenarios";
import { LabView } from "./LabView";
import { openDetails, pickEngine } from "./lab-test-utils";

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
    openDetails("State");
    const inspector = within(screen.getByRole("region", { name: "Engine state" }));

    expect(
      inspector.getByText('["s1"]', { selector: '[data-key="footprint"]' }),
    ).toBeInTheDocument();
  });

  it("marks a 2.0-only scenario as passing", () => {
    render(<LabView scenarios={[stepped]} syncUrl={false} />);

    expect(screen.getByText("1 of 1 scenarios pass")).toBeInTheDocument();
  });

  it("reaches 2.0-only methods, which the 1.x renderer's wrapper does not expose", () => {
    const linked = {
      ...stepped,
      id: "engine-goto",
      schema: { ...stepped.schema, id: "engine-goto", settings: { displayMode: "conversational" } },
      steps: [
        { do: "nextQuestion" },
        { do: "goToStep", step: "a", expect: { returns: true, state: { currentQuestionId: "a" } } },
      ],
    } as unknown as Scenario;
    render(<LabView scenarios={[linked]} syncUrl={false} />);

    fireEvent.click(screen.getByRole("button", { name: "Go to step 2" }));

    openDetails("Checks");
    const steps = within(screen.getByRole("region", { name: "Steps" }));
    expect(steps.getAllByRole("listitem")[1]).toHaveAttribute("data-status", "passed");
  });

  it("plays draft steps, which wait on storage, and resumes on the saved path", async () => {
    const drafted = {
      ...stepped,
      id: "engine-draft",
      schema: { ...stepped.schema, id: "engine-draft" },
      steps: [
        { do: "nextSection" },
        { do: "saveDraft" },
        {
          do: "resumeDraft",
          expect: {
            returns: true,
            state: { currentSectionId: "s2", footprint: ["s1", "s2"], footprintIndex: 1 },
          },
        },
      ],
    } as unknown as Scenario;
    render(<LabView scenarios={[drafted]} syncUrl={false} />);

    fireEvent.click(screen.getByRole("button", { name: "Go to step 3" }));

    openDetails("Checks");
    const steps = within(screen.getByRole("region", { name: "Steps" }));
    await waitFor(() =>
      expect(steps.getAllByRole("listitem")[2]).toHaveAttribute("data-status", "passed"),
    );
  });

  it("picking a lean engine runs the visible form lean, reported under Network", async () => {
    render(<LabView scenarios={[stepped]} syncUrl={false} />);
    pickEngine("instant");
    openDetails("Network");
    const loading = within(screen.getByRole("region", { name: "Lean loading" }));

    const form = within(screen.getByRole("region", { name: "Form" }));
    await waitFor(() => expect(form.getByLabelText("A")).toBeInTheDocument());
    expect(loading.getAllByRole("listitem", { name: /^Request/ }).length).toBeGreaterThan(0);
  });

  it("offline, the form itself shows the load failure, with Retry", async () => {
    render(<LabView scenarios={[stepped]} syncUrl={false} />);
    pickEngine("offline");

    const form = within(screen.getByRole("region", { name: "Form" }));
    // The engine retries twice with backoff before giving up.
    await waitFor(() => expect(form.getByRole("alert")).toBeInTheDocument(), { timeout: 5000 });
    expect(form.getByRole("button", { name: "Retry" })).toBeInTheDocument();
  }, 10_000);

  it("shows the form's step URL, and opening a link goes through the guard", () => {
    render(<LabView scenarios={[stepped]} syncUrl={false} />);
    const url = within(screen.getByRole("region", { name: "Step URL" }));
    const openLink = (id: string) => {
      fireEvent.change(url.getByLabelText("Open a link to step"), { target: { value: id } });
      fireEvent.click(url.getByRole("button", { name: "Open" }));
    };
    expect(url.getByText("?step=s1")).toBeInTheDocument();

    openLink("s2");
    expect(url.getByRole("status")).toHaveTextContent(/Refused “s2”/);
    expect(url.getByText("?step=s1")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Next step" }));
    expect(url.getByText("?step=s2")).toBeInTheDocument();
    openLink("s1");
    expect(url.getByRole("status")).toHaveTextContent(/Opened “s1”/);
    expect(url.getByText("?step=s1")).toBeInTheDocument();
  });
});
