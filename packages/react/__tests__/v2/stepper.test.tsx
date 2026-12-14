import { describe, it, expect } from "vitest";
import { act, fireEvent, render, renderHook, screen, within } from "@testing-library/react";
import { createEngine, type FormEngineSchema } from "@squaredr/fieldcraft";
import { FormRenderer, layouts, useStepList, type LayoutInput, type StepperSlotProps } from "../../src";

// L5 stepper (owner, 2026-12-13): a left rail of steps with their status
// from the respondent's path (done, current, upcoming, skipped); a step is
// a button only when the engine lets them go there. On a phone, a strip
// that opens the list. A step left behind on another branch shows Skipped.

function schemaFor(displayMode: string): FormEngineSchema {
  return {
    id: "stepper",
    version: "1.0.0",
    title: "Claim",
    submitAction: { type: "callback" },
    settings: { displayMode },
    sections: [
      {
        id: "policy",
        title: "Policy",
        questions: [{ id: "theft", type: "short_text", label: "Was it theft?" }],
      },
      {
        id: "police",
        title: "Police report",
        showIf: { field: "theft", operator: "eq", value: "yes" },
        questions: [{ id: "ref", type: "short_text", label: "Reference" }],
      },
      { id: "evidence", title: "Evidence", questions: [{ id: "notes", type: "short_text", label: "Notes" }] },
    ],
  } as unknown as FormEngineSchema;
}

function draw(displayMode = "stepped", layout: LayoutInput = "stepper", slots?: object) {
  const engine = createEngine(schemaFor(displayMode), { telemetry: false });
  const view = render(<FormRenderer engine={engine} layout={layout} slots={slots} />);
  const rail = () => view.container.querySelector<HTMLElement>("[data-slot='stepper']")!;
  const steps = () => [...rail().querySelectorAll<HTMLElement>("[data-slot='stepper-step']")];
  const states = () => steps().map((s) => `${s.dataset.stepId}:${s.dataset.state}`);
  const next = () => fireEvent.click(screen.getByRole("button", { name: "Next" }));
  return { engine, rail, steps, states, next, ...view };
}

describe("the stepper preset", () => {
  it("is a left rail with the section in the body, and buttons pinned on phones", () => {
    expect(layouts.stepper).toMatchObject({ shell: "stepper", navigation: "responsive", sections: "full" });
  });
});

describe("the rail", () => {
  it("lists the steps on the path with their status; only reachable ones are buttons", () => {
    const { states, rail } = draw();
    expect(states()).toEqual(["policy:current", "evidence:upcoming"]);
    expect(within(rail()).queryByRole("button", { name: /Evidence/ })).toBeNull();
    expect(rail().querySelector("[aria-current='step']")).toHaveTextContent("Policy");
  });

  it("marks steps done and lets the respondent go back to them", () => {
    const { states, next, rail, engine } = draw();
    next();
    expect(states()).toEqual(["policy:done", "evidence:current"]);
    fireEvent.click(within(rail()).getByRole("button", { name: /Policy/ }));
    expect(engine.getState().currentSectionId).toBe("policy");
  });

  it("lets them go forward again to a step they have reached", () => {
    const { next, rail, engine } = draw();
    next();
    fireEvent.click(within(rail()).getByRole("button", { name: /Policy/ }));
    fireEvent.click(within(rail()).getByRole("button", { name: /Evidence/ }));
    expect(engine.getState().currentSectionId).toBe("evidence");
  });

  it("shows a step left behind on another branch as Skipped, not clickable", () => {
    const { engine, next, states, rail } = draw();
    act(() => engine.setValue("theft", "yes"));
    next();
    expect(engine.getState().currentSectionId).toBe("police");
    fireEvent.click(within(rail()).getByRole("button", { name: /Policy/ }));
    act(() => engine.setValue("theft", "no"));
    expect(states()).toEqual(["policy:current", "police:skipped", "evidence:upcoming"]);
    const skipped = rail().querySelector("[data-step-id='police']")!;
    expect(skipped).toHaveTextContent("Skipped");
    expect(within(skipped as HTMLElement).queryByRole("button")).toBeNull();
  });
});

describe("on a phone", () => {
  it("a strip names the step and opens the list", () => {
    const { rail } = draw();
    const strip = within(rail()).getByRole("button", { name: /Step 1 of 2/ });
    expect(strip).toHaveTextContent("Policy");
    expect(strip).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(strip);
    expect(strip).toHaveAttribute("aria-expanded", "true");
    expect(rail()).toHaveAttribute("data-open");
  });
});

describe("other display modes", () => {
  it("conversational: sections in the rail, following the question", () => {
    const { states, next } = draw("conversational");
    expect(states()).toEqual(["policy:current", "evidence:upcoming"]);
    next();
    expect(states()).toEqual(["policy:done", "evidence:current"]);
  });

  it("classic: every section as a link to it", () => {
    const { rail } = draw("classic");
    const links = within(rail()).getAllByRole("link");
    expect(links.map((l) => l.getAttribute("href")!.replace(/^#fc_[A-Za-z0-9]+_/, "#"))).toEqual(["#fc-section-title-policy", "#fc-section-title-evidence"]);
  });
});

describe("escape hatches", () => {
  it("useStepList gives the same steps", () => {
    const engine = createEngine(schemaFor("stepped"), { telemetry: false });
    const { result } = renderHook(() => useStepList(engine));
    expect(result.current.steps.map((s) => s.status)).toEqual(["current", "upcoming"]);
    expect(result.current.steps[1].canGo).toBe(false);
  });

  it("the Stepper slot replaces the rail", () => {
    function Mine({ steps, current }: StepperSlotProps) {
      return <ol data-testid="mine">{steps.map((s) => <li key={s.id}>{s.title}:{s.status}</li>)} {current}</ol>;
    }
    const { container } = draw("stepped", "stepper", { Stepper: Mine });
    expect(container.querySelector("[data-slot='stepper']")).toBeNull();
    expect(screen.getByTestId("mine")).toHaveTextContent("Policy:current");
  });
});
