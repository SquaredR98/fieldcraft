import { describe, it, expect } from "vitest";
import { StrictMode } from "react";
import { render, screen, fireEvent, within } from "@testing-library/react";
import type { Scenario } from "@squaredr/fieldcraft-scenarios";
import { LabView } from "./LabView";
import { openDetails } from "./lab-test-utils";

// Three questions, so applying a step twice would visibly land on the wrong one.
const walk: Scenario = {
  id: "walk",
  title: "Walk",
  schema: {
    id: "lab-walk",
    version: "1.0.0",
    title: "Walk",
    submitAction: { type: "callback" },
    settings: { displayMode: "conversational" },
    sections: [
      {
        id: "s",
        title: "S",
        questions: [
          { id: "q1", type: "short_text", label: "First question", required: true },
          { id: "q2", type: "short_text", label: "Second question" },
          { id: "q3", type: "short_text", label: "Third question" },
        ],
      },
    ],
  },
  steps: [
    { do: "setValue", field: "q1", value: "hello", expect: { state: { values: { q1: "hello" } } } },
    { do: "nextQuestion", expect: { returns: true, state: { currentQuestionId: "q2" } } },
    // Wrong on purpose, so the failure display has something to show.
    { do: "nextQuestion", expect: { state: { currentQuestionId: "q1" } } },
  ],
};

const steps = () => within(screen.getByRole("region", { name: "Steps" }));
// Playback controls live in the player bar above the form.
const story = () => within(screen.getByRole("group", { name: "Player" }));
const stepItems = () => steps().getAllByRole("listitem");
const statusOf = (i: number) => stepItems()[i].getAttribute("data-status");

function open(search = "", strict = false) {
  window.history.replaceState(null, "", `/${search}`);
  const ui = <LabView scenarios={[walk]} />;
  const view = render(strict ? <StrictMode>{ui}</StrictMode> : ui);
  openDetails("Checks");
  return view;
}

// Labels also appear in the path map, so look for them in the form itself.
const form = () => within(screen.getByRole("region", { name: "Form" }));

describe("step controls", () => {
  it("starts at step 0 with every step pending", () => {
    open();

    expect(steps().getByText("0 / 3")).toBeInTheDocument();
    expect([0, 1, 2].map(statusOf)).toEqual(["pending", "pending", "pending"]);
  });

  it("applies steps to the renderer's own engine, so the form moves", () => {
    open();

    fireEvent.click(story().getByRole("button", { name: "Next step" }));
    fireEvent.click(story().getByRole("button", { name: "Next step" }));

    expect(form().getByText("Second question")).toBeInTheDocument();
    expect(steps().getByText("2 / 3")).toBeInTheDocument();
  });

  it("marks passing steps passed, and shows a failing check's expected and actual values", () => {
    open();
    fireEvent.click(steps().getByRole("button", { name: "Replay to step 3" }));

    expect([0, 1, 2].map(statusOf)).toEqual(["passed", "passed", "failed"]);
    const failed = within(stepItems()[2]);
    expect(failed.getByText("state.currentQuestionId")).toBeInTheDocument();
    expect(failed.getByText('"q1"')).toBeInTheDocument();
    expect(failed.getByText('"q3"')).toBeInTheDocument();
  });

  it("Play applies every remaining step and then disables Step and Play", () => {
    open();
    fireEvent.click(steps().getByRole("button", { name: "Replay to step 3" }));

    expect(steps().getByText("3 / 3")).toBeInTheDocument();
    expect(story().getByRole("button", { name: "Next step" })).toBeDisabled();
    expect(story().getByRole("button", { name: "Play all" })).toBeDisabled();
  });

  it("Reset returns to step 0 on a fresh engine", () => {
    open();
    fireEvent.click(steps().getByRole("button", { name: "Replay to step 3" }));

    fireEvent.click(story().getByRole("button", { name: "Reset" }));

    expect(screen.getByLabelText(/First question/)).toHaveValue("");
    expect(steps().getByText("0 / 3")).toBeInTheDocument();
    expect([0, 1, 2].map(statusOf)).toEqual(["pending", "pending", "pending"]);
  });

  it("keeps ?step in the URL without growing browser history", () => {
    open("?scenario=walk&step=0");
    const before = window.history.length;

    fireEvent.click(story().getByRole("button", { name: "Next step" }));
    fireEvent.click(story().getByRole("button", { name: "Next step" }));

    expect(window.location.search).toBe("?scenario=walk&step=2");
    expect(window.history.length).toBe(before);
  });

  it("replays to the step named in the URL on load", () => {
    open("?scenario=walk&step=2");

    expect(form().getByText("Second question")).toBeInTheDocument();
    expect(steps().getByText("2 / 3")).toBeInTheDocument();
    expect([0, 1, 2].map(statusOf)).toEqual(["passed", "passed", "pending"]);
  });

  it("jumping back replays from a fresh engine, matching a direct walk to that step", () => {
    open();
    fireEvent.click(steps().getByRole("button", { name: "Replay to step 3" }));

    fireEvent.click(steps().getByRole("button", { name: "Replay to step 1" }));

    expect(screen.getByLabelText(/First question/)).toHaveValue("hello");
    expect(steps().getByText("1 / 3")).toBeInTheDocument();
    expect([0, 1, 2].map(statusOf)).toEqual(["passed", "pending", "pending"]);
  });

  it("does not apply steps twice under StrictMode's double mount", () => {
    open("?scenario=walk&step=2", true);

    expect(form().getByText("Second question")).toBeInTheDocument();
    expect(form().queryByText("Third question")).not.toBeInTheDocument();
    expect(steps().getByText("2 / 3")).toBeInTheDocument();
  });

  it("is deterministic: the same URL gives the same results every time", () => {
    const statuses = () => [0, 1, 2].map(statusOf);

    const first = open("?scenario=walk&step=3");
    const a = statuses();
    first.unmount();
    open("?scenario=walk&step=3");

    expect(statuses()).toEqual(a);
  });
});
