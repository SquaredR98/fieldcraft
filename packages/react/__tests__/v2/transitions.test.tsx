import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { ReactNode } from "react";
import { act, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { createEngine, type FormEngineSchema } from "@squaredr/fieldcraft";
import {
  FormRenderer,
  layouts,
  useStepTransition,
  type LayoutInput,
  type StepTransitionSlotProps,
} from "../../src";

// L4.2 (owner, 2026-12-12): steps animate in, by direction. The renderer
// decides when and which way; how is a setting, your CSS, or your component.

function engineFor(displayMode: "conversational" | "stepped" | "classic", required = false) {
  const schema = {
    id: "tr",
    version: "1.0.0",
    title: "T",
    submitAction: { type: "callback" },
    settings: { displayMode },
    sections: [
      {
        id: "a",
        title: "A",
        questions: [
          { id: "one", type: "short_text", label: "One", required },
          { id: "two", type: "short_text", label: "Two" },
        ],
      },
      { id: "b", title: "B", questions: [{ id: "three", type: "short_text", label: "Three" }] },
    ],
  } as unknown as FormEngineSchema;
  return createEngine(schema, { telemetry: false });
}

describe("useStepTransition", () => {
  it("starts with no direction, on the first step", () => {
    const { result } = renderHook(() => useStepTransition(engineFor("conversational")));
    expect(result.current).toMatchObject({ stepId: "one", direction: null, isFirst: true });
  });

  it("reads forward and back from the path", () => {
    const engine = engineFor("conversational");
    const { result } = renderHook(() => useStepTransition(engine));
    act(() => void engine.nextQuestion());
    expect(result.current).toMatchObject({ stepId: "two", previousStepId: "one", direction: "forward", isFirst: false });
    act(() => void engine.prevQuestion());
    expect(result.current).toMatchObject({ stepId: "one", previousStepId: "two", direction: "back" });
  });

  it("does not move when Next is refused", () => {
    const engine = engineFor("conversational", true);
    const { result } = renderHook(() => useStepTransition(engine));
    act(() => void engine.nextQuestion());
    expect(result.current).toMatchObject({ stepId: "one", direction: null });
  });

  it("steps by section in stepped mode, and has no steps in classic", () => {
    const stepped = engineFor("stepped");
    const { result } = renderHook(() => useStepTransition(stepped));
    act(() => void stepped.nextSection());
    expect(result.current).toMatchObject({ stepId: "b", direction: "forward" });
    expect(renderHook(() => useStepTransition(engineFor("classic"))).result.current.stepId).toBeNull();
  });
});

function draw(displayMode: "conversational" | "stepped", layout?: LayoutInput, slots?: object) {
  const engine = engineFor(displayMode);
  const view = render(<FormRenderer engine={engine} layout={layout} slots={slots} />);
  const step = () => view.container.querySelector<HTMLElement>(".fc-step");
  const next = () => fireEvent.click(screen.getByRole("button", { name: "Next" }));
  const back = () => fireEvent.click(screen.getByRole("button", { name: "Back" }));
  return { engine, step, next, back, ...view };
}

describe("the step frame", () => {
  it("presets slide, and the first screen does not animate", () => {
    expect(layouts.card.motion).toBe("slide");
    const { step } = draw("conversational");
    expect(step()).not.toHaveAttribute("data-motion");
  });

  it("marks the step coming in with its style and direction", () => {
    const { step, next, back } = draw("conversational");
    next();
    expect(step()).toHaveAttribute("data-motion", "slide");
    expect(step()).toHaveAttribute("data-direction", "forward");
    back();
    expect(step()).toHaveAttribute("data-direction", "back");
  });

  it("wraps the section in stepped mode", () => {
    const { step, next } = draw("stepped");
    next();
    expect(step()).toHaveAttribute("data-direction", "forward");
    expect(step()).toContainElement(screen.getByLabelText(/^Three/));
  });

  it("takes a style name, including your own", () => {
    const { step, next } = draw("conversational", { motion: "zoom" } as LayoutInput);
    next();
    expect(step()).toHaveAttribute("data-motion", "zoom");
  });

  it("can animate the first screen, and set timing", () => {
    const { step } = draw("conversational", {
      motion: { enter: "slide", first: "fade", duration: "400ms", stagger: "40ms" },
    } as LayoutInput);
    expect(step()).toHaveAttribute("data-motion", "fade");
    expect(step()).toHaveAttribute("data-first");
    expect(step()!.style.getPropertyValue("--fc-motion-duration")).toBe("400ms");
    expect(step()).toHaveAttribute("data-stagger");
  });

  it("does nothing with motion none", () => {
    const { step, next } = draw("conversational", { motion: "none" } as LayoutInput);
    next();
    expect(step()).not.toHaveAttribute("data-motion");
  });
});

describe("the StepTransition slot", () => {
  it("gets the step and its direction, and draws it", () => {
    const seen: Omit<StepTransitionSlotProps, "children">[] = [];
    function Mine({ children, ...props }: StepTransitionSlotProps & { children: ReactNode }) {
      seen.push(props);
      return <section data-testid="mine">{children}</section>;
    }
    const { step, next } = draw("conversational", undefined, { StepTransition: Mine });
    next();
    expect(step()).toBeNull();
    expect(screen.getByTestId("mine")).toContainElement(screen.getByLabelText(/^Two/));
    expect(seen.at(-1)).toMatchObject({ stepId: "two", direction: "forward", isFirst: false, motion: "slide" });
  });
});

describe("the CSS", () => {
  const css = readFileSync(resolve(__dirname, "../../src/styles/formengine.css"), "utf8");
  const rules = css.slice(css.indexOf("Step transitions"));

  it("respects reduced motion", () => {
    expect(rules).toContain("prefers-reduced-motion: reduce");
  });

  it("leaves no transform behind once a step has come in", () => {
    // A finished animation that keeps its transform makes the step a
    // containing block, and fixed overlays inside it go wrong.
    expect(rules).not.toMatch(/animation[^;]*\b(both|forwards)\b/);
  });
});
