import { describe, it, expect } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { createEngine, type FormEngineSchema } from "@squaredr/fieldcraft";
import { useChapters, useStepNavigation, useStepProgress } from "../../src";

// Control pass C4 (owner, 2026-12-12): the state the renderer derives for its
// header and footer is a hook, so a developer can draw their own.

function engineFor(displayMode: "conversational" | "stepped" | "classic") {
  const schema = {
    id: "h",
    version: "1.0.0",
    title: "H",
    submitAction: { type: "callback" },
    settings: { displayMode },
    sections: [
      {
        id: "a",
        title: "About you",
        questions: [
          { id: "name", type: "short_text", label: "Name" },
          { id: "age", type: "number", label: "Age" },
        ],
      },
      { id: "b", title: "Delivery", questions: [{ id: "city", type: "short_text", label: "City" }] },
    ],
  } as unknown as FormEngineSchema;
  return createEngine(schema, { telemetry: false });
}

describe("useStepProgress", () => {
  it("counts questions in conversational mode", () => {
    const engine = engineFor("conversational");
    const { result } = renderHook(() => useStepProgress(engine));
    expect(result.current).toMatchObject({ unit: "question", current: 1, total: 3 });
    act(() => void engine.nextQuestion());
    expect(result.current?.current).toBe(2);
  });

  it("counts sections in stepped mode", () => {
    const engine = engineFor("stepped");
    const { result } = renderHook(() => useStepProgress(engine));
    expect(result.current).toMatchObject({ unit: "section", current: 1, total: 2 });
  });

  it("is null in classic mode, which has no steps", () => {
    const { result } = renderHook(() => useStepProgress(engineFor("classic")));
    expect(result.current).toBeNull();
  });
});

describe("useChapters", () => {
  it("names the current part and marks every section", () => {
    const engine = engineFor("conversational");
    const { result } = renderHook(() => useChapters(engine));
    expect(result.current).toMatchObject({ current: 1, total: 2, title: "About you" });
    expect(result.current.sections.map((s) => s.state)).toEqual(["current", "upcoming"]);
    act(() => {
      engine.nextQuestion();
      engine.nextQuestion();
    });
    expect(result.current).toMatchObject({ current: 2, title: "Delivery" });
    expect(result.current.sections.map((s) => s.state)).toEqual(["done", "current"]);
  });
});

describe("useStepNavigation", () => {
  it("moves by question in conversational mode", () => {
    const engine = engineFor("conversational");
    const { result } = renderHook(() => useStepNavigation(engine));
    expect(result.current).toMatchObject({ canGoBack: false, canGoForward: true, isLast: false });
    act(() => void result.current.next());
    expect(engine.getState().currentQuestionId).toBe("age");
    expect(result.current.canGoBack).toBe(true);
    act(() => void result.current.back());
    expect(engine.getState().currentQuestionId).toBe("name");
  });

  it("moves by section in stepped mode, and knows the last step", () => {
    const engine = engineFor("stepped");
    const { result } = renderHook(() => useStepNavigation(engine));
    act(() => void result.current.next());
    expect(engine.getState().currentSectionId).toBe("b");
    expect(result.current.isLast).toBe(true);
  });
});
