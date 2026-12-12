import { describe, it, expect } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { createEngine, type FormEngineSchema } from "@squaredr/fieldcraft";
import { FormRenderer, type MessagesInput } from "../../src";

// L4.3 (owner, 2026-12-12; REACT-16, REACT-23): in conversational mode a
// display field is either a step of its own (welcome screens, and any marked
// `step: true`) or shown with the question it sits next to. None vanish.

const welcome = {
  id: "hello",
  type: "welcome-screen",
  label: "Welcome",
  config: { type: "welcome-screen", heading: "Let's begin" },
};
const chapter = {
  id: "part2",
  type: "info_block",
  label: "Part 2",
  step: true,
  config: { type: "info_block", content: "Now, your symptoms", variant: "info" },
};
const note = {
  id: "note",
  type: "info_block",
  label: "Note",
  config: { type: "info_block", content: "We keep this private", variant: "info" },
};
const tail = {
  id: "tail",
  type: "info_block",
  label: "Tail",
  config: { type: "info_block", content: "That is all for now", variant: "info" },
};

function draw(questions: unknown[], messages?: MessagesInput) {
  const schema = {
    id: "ps",
    version: "1.0.0",
    title: "Intake",
    submitAction: { type: "callback" },
    settings: { displayMode: "conversational" },
    sections: [{ id: "s", title: "S", questions }],
  } as unknown as FormEngineSchema;
  const engine = createEngine(schema, { telemetry: false });
  const view = render(<FormRenderer engine={engine} layout="app-shell" messages={messages} />);
  return { engine, ...view };
}

const name = { id: "name", type: "short_text", label: "Name" };
const age = { id: "age", type: "number", label: "Age" };

describe("presentation steps", () => {
  it("a welcome screen is the first screen, counted in progress, with Continue", () => {
    const { container } = draw([welcome, name]);
    expect(screen.getByText("Let's begin")).toBeInTheDocument();
    expect(screen.queryByLabelText(/^Name/)).toBeNull();
    expect(container.querySelector("[data-slot='form-header']")).toHaveTextContent("Step 1 of 2");
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    expect(screen.getByLabelText(/^Name/)).toBeInTheDocument();
  });

  it("its own Start button moves on too, and is translatable", () => {
    draw([welcome, name], { "welcome.start": "Los geht's" });
    fireEvent.click(screen.getByRole("button", { name: "Los geht's" }));
    expect(screen.getByLabelText(/^Name/)).toBeInTheDocument();
  });

  it("a display field marked step is a screen of its own", () => {
    const { container } = draw([name, chapter, age]);
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(screen.getByText("Now, your symptoms")).toBeInTheDocument();
    expect(screen.queryByLabelText(/^Age/)).toBeNull();
    expect(container.querySelector(".fc-step")).toHaveAttribute("data-kind", "presentation");
  });

  it("other display fields show with the question after them", () => {
    const { container } = draw([name, note, age]);
    expect(screen.queryByText("We keep this private")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(screen.getByText("We keep this private")).toBeInTheDocument();
    expect(screen.getByLabelText(/^Age/)).toBeInTheDocument();
    expect(container.querySelector(".fc-step")).toHaveAttribute("data-kind", "question");
  });

  it("one at the end of a section shows with the last question", () => {
    draw([name, tail]);
    expect(screen.getByText("That is all for now")).toBeInTheDocument();
  });

  it("Continue is a message", () => {
    draw([welcome, name], { "nav.continue": "Weiter" });
    expect(screen.getByRole("button", { name: "Weiter" })).toBeInTheDocument();
  });
});
