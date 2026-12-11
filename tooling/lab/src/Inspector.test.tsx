import { describe, it, expect } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import type { Scenario } from "@squaredr/fieldcraft-scenarios";
import { LabView } from "./LabView";
import { openDetails } from "./lab-test-utils";

const twoSections: Scenario = {
  id: "inspect",
  title: "Inspect",
  schema: {
    id: "lab-inspect",
    version: "1.0.0",
    title: "Inspect",
    submitAction: { type: "callback" },
    settings: { displayMode: "conversational" },
    sections: [
      {
        id: "s1",
        title: "One",
        questions: [
          { id: "q1", type: "short_text", label: "First question", required: true },
          { id: "q2", type: "short_text", label: "Second question" },
        ],
      },
      {
        id: "s2",
        title: "Two",
        questions: [{ id: "q3", type: "short_text", label: "Third question" }],
      },
    ],
  },
  steps: [
    { do: "nextQuestion" }, // refused: q1 is required
    { do: "setValue", field: "q1", value: "hello" },
    { do: "nextQuestion" },
    { do: "nextQuestion" },
  ],
};

function open(search = "") {
  window.history.replaceState(null, "", `/${search}`);
  const view = render(<LabView scenarios={[twoSections]} />);
  openDetails("State");
  return view;
}

const inspector = () => within(screen.getByRole("region", { name: "Engine state" }));
const read = (key: string) => {
  const cell = screen
    .getByRole("region", { name: "Engine state" })
    .querySelector(`[data-key="${key}"]`);
  if (!cell) {
    throw new Error(`no inspector row for ${key}`);
  }
  return cell.textContent;
};
const step = () => fireEvent.click(screen.getByRole("button", { name: "Next step" }));

describe("inspector", () => {
  it("shows where the engine is when the scenario opens", () => {
    open();

    expect(read("currentSectionId")).toBe("s1");
    expect(read("currentQuestionId")).toBe("q1");
    expect(read("questionPosition")).toBe("1 / 3");
    expect(read("visitedSectionIds")).toBe('["s1"]');
  });

  it("follows scripted steps live", () => {
    open();
    step();
    step();
    step();

    expect(read("currentQuestionId")).toBe("q2");
    expect(read("values")).toContain('"q1":"hello"');
  });

  it("follows the respondent typing into the form directly, not only steps", () => {
    open();

    fireEvent.change(screen.getByLabelText(/First question/), { target: { value: "typed" } });

    expect(read("values")).toContain('"q1":"typed"');
  });

  it("shows the errors from a refused advance", () => {
    open();
    step();

    expect(read("errors")).toContain('"q1"');
    expect(read("currentQuestionId")).toBe("q1");
  });

  it("shows the navigation flags", () => {
    open();
    expect(read("canGoPrevQuestion")).toBe("false");

    step();
    step();
    step();
    step();

    expect(read("currentQuestionId")).toBe("q3");
    expect(read("canGoNextQuestion")).toBe("false");
    expect(read("canGoPrevQuestion")).toBe("true");
  });

  it("records sections as they are visited", () => {
    open("?scenario=inspect&step=4");

    expect(read("currentSectionId")).toBe("s2");
    expect(read("visitedSectionIds")).toBe('["s1","s2"]');
  });

  it("follows the new engine after Reset instead of the old one", () => {
    open("?scenario=inspect&step=4");

    fireEvent.click(screen.getByRole("button", { name: "Reset" }));

    expect(read("currentQuestionId")).toBe("q1");
    expect(read("values")).toBe("{}");

    // A stale subscription would miss this, which only the new engine sees.
    fireEvent.change(screen.getByLabelText(/First question/), { target: { value: "after reset" } });
    expect(read("values")).toContain('"q1":"after reset"');
  });

  it("shows the footprint and where the respondent is on it", () => {
    open("?scenario=inspect&step=4");

    expect(read("footprint")).toBe('["q1","q2","q3"]');
    expect(read("footprintIndex")).toBe("2");

    fireEvent.click(screen.getByRole("button", { name: "Reset" }));

    expect(read("footprint")).toBe('["q1"]');
    expect(read("footprintIndex")).toBe("0");
  });

  it("is labelled as the engine's state", () => {
    open();

    expect(inspector().getByText("currentQuestionId")).toBeInTheDocument();
  });
});
