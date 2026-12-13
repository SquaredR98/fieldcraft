import { describe, it, expect, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { createEngine, type FormEngineSchema } from "@squaredr/fieldcraft";
import { FormRenderer, type ReviewSlotProps } from "../../src";

// L6 review step (owner, 2026-12-13): with settings.review, the last step
// leads to a review of every answer, grouped by section, each section with
// Edit; Submit happens only from there.

function schemaFor(displayMode: string, review = true): FormEngineSchema {
  return {
    id: "rv",
    version: "1.0.0",
    title: "Order",
    submitAction: { type: "callback" },
    settings: { displayMode, review },
    sections: [
      {
        id: "you",
        title: "About you",
        questions: [
          { id: "name", type: "short_text", label: "Full name", required: true },
          { id: "email", type: "email", label: "Email" },
        ],
      },
      {
        id: "delivery",
        title: "Delivery",
        questions: [
          {
            id: "speed",
            type: "single_select",
            label: "Speed",
            options: [
              { value: "std", label: "Standard" },
              { value: "exp", label: "Express" },
            ],
          },
        ],
      },
    ],
  } as unknown as FormEngineSchema;
}

function draw(displayMode = "stepped", review = true, props: object = {}) {
  const onSubmit = vi.fn();
  const engine = createEngine(schemaFor(displayMode, review), { telemetry: false, onSubmit });
  const view = render(<FormRenderer engine={engine} autoAdvance={false} {...props} />);
  const review_ = () => view.container.querySelector<HTMLElement>("[data-slot='review']");
  const click = (name: string | RegExp) => fireEvent.click(screen.getByRole("button", { name }));
  return { engine, onSubmit, review: review_, click, ...view };
}

function fillAndReachEnd(engine: ReturnType<typeof createEngine>, click: (n: string | RegExp) => void) {
  fireEvent.change(screen.getByLabelText(/^Full name/), { target: { value: "Ada" } });
  click("Next");
  fireEvent.click(screen.getByRole("radio", { name: /Express/ }));
  void engine;
}

describe("the review step", () => {
  it("is off unless the schema asks: the last step submits", async () => {
    const { engine, click, onSubmit } = draw("stepped", false);
    fillAndReachEnd(engine, click);
    click("Submit");
    await waitFor(() => expect(onSubmit).toHaveBeenCalledOnce());
  });

  it("the last step leads to a review of every answer, by section", () => {
    const { engine, click, review } = draw();
    fillAndReachEnd(engine, click);
    click("Review answers");
    expect(screen.getByRole("heading", { name: "Review your answers" })).toBeInTheDocument();
    const you = within(review()!.querySelector("[data-section-id='you']") as HTMLElement);
    expect(you.getByText("Full name").nextElementSibling).toHaveTextContent("Ada");
    expect(you.getByText("Email").nextElementSibling).toHaveTextContent("Not answered");
    const delivery = within(review()!.querySelector("[data-section-id='delivery']") as HTMLElement);
    expect(delivery.getByText("Speed").nextElementSibling).toHaveTextContent("Express");
  });

  it("submits only from the review", async () => {
    const { engine, click, onSubmit } = draw();
    fillAndReachEnd(engine, click);
    click("Review answers");
    expect(onSubmit).not.toHaveBeenCalled();
    click("Submit");
    await waitFor(() => expect(onSubmit).toHaveBeenCalledOnce());
  });

  it("Edit goes to that section; its button leads back to the review", () => {
    const { engine, click, review } = draw();
    fillAndReachEnd(engine, click);
    click("Review answers");
    fireEvent.click(within(review()!.querySelector("[data-section-id='you']") as HTMLElement).getByRole("button", { name: /Edit/ }));
    expect(review()).toBeNull();
    expect(engine.getState().currentSectionId).toBe("you");
    fireEvent.change(screen.getByLabelText(/^Full name/), { target: { value: "Ada L." } });
    click("Back to review");
    expect(review()).toHaveTextContent("Ada L.");
  });

  it("Back from the review returns to the last step", () => {
    const { engine, click, review } = draw();
    fillAndReachEnd(engine, click);
    click("Review answers");
    click("Back");
    expect(review()).toBeNull();
    expect(engine.getState().currentSectionId).toBe("delivery");
  });

  it("will not open with an invalid answer: it shows the error instead", () => {
    const { click, review } = draw("classic");
    click("Review answers");
    expect(review()).toBeNull();
    expect(screen.getByText("This field is required")).toBeInTheDocument();
  });

  it("works in conversational and classic mode", () => {
    const conv = draw("conversational");
    fireEvent.change(screen.getByLabelText(/^Full name/), { target: { value: "Ada" } });
    conv.click("Next");
    conv.click("Next");
    fireEvent.click(screen.getByRole("radio", { name: /Express/ }));
    conv.click("Review answers");
    expect(conv.review()).not.toBeNull();
    conv.unmount();

    const classic = draw("classic");
    fireEvent.change(screen.getByLabelText(/^Full name/), { target: { value: "Ada" } });
    classic.click("Review answers");
    expect(classic.review()).toHaveTextContent("Ada");
  });

  it("in the stepper, every step is done while the review is open", () => {
    const { engine, click } = draw("stepped", true, { layout: "stepper" });
    fillAndReachEnd(engine, click);
    click("Review answers");
    const states = [...document.querySelectorAll<HTMLElement>("[data-slot='stepper-step']")].map((s) => s.dataset.state);
    expect(states).toEqual(["done", "done"]);
    expect(document.querySelector(".fc-stepper__strip")).toHaveTextContent("Review your answers");
  });

  it("its text is messages", () => {
    const { engine, click } = draw("stepped", true, { messages: { "review.title": "Prüfen", "review.open": "Prüfen gehen" } });
    fillAndReachEnd(engine, click);
    click("Prüfen gehen");
    expect(screen.getByRole("heading", { name: "Prüfen" })).toBeInTheDocument();
  });

  it("the Review slot replaces the summary, with the same data", () => {
    function Mine({ sections }: ReviewSlotProps) {
      return <ul data-testid="mine">{sections.map((s) => <li key={s.id}>{s.title}: {s.answers.map((a) => a.value).join(",")}</li>)}</ul>;
    }
    const { engine, click } = draw("stepped", true, { slots: { Review: Mine } });
    fillAndReachEnd(engine, click);
    click("Review answers");
    expect(screen.getByTestId("mine")).toHaveTextContent("About you: Ada,");
  });
});

// Found by acceptance agent T1 (2026-12-13): after Edit and "Back to review",
// the review still listed every answer but Submit sent only the edited
// step's. The response must match what the review shows.
describe("submitting after an Edit round trip", () => {
  it.each(["stepped", "conversational"])("%s: sends every answer the review shows", async (mode) => {
    const { engine, click, review, onSubmit } = draw(mode);
    if (mode === "stepped") {
      fillAndReachEnd(engine, click);
    } else {
      fireEvent.change(screen.getByLabelText(/^Full name/), { target: { value: "Ada" } });
      click("Next");
      click("Next");
      fireEvent.click(screen.getByRole("radio", { name: /Express/ }));
    }
    click("Review answers");
    fireEvent.click(within(review()!.querySelector("[data-section-id='you']") as HTMLElement).getByRole("button", { name: /Edit/ }));
    fireEvent.change(screen.getByLabelText(/^Full name/), { target: { value: "Ada L." } });
    click("Back to review");
    expect(review()).toHaveTextContent("Express");
    click("Submit");
    await waitFor(() => expect(onSubmit).toHaveBeenCalledOnce());
    const values = onSubmit.mock.calls[0][0].values;
    expect(values).toMatchObject({ name: "Ada L.", speed: "exp" });
  });
});
