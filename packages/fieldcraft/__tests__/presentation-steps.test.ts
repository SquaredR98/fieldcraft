import { describe, it, expect } from "vitest";
import {
  compile as compileFlow,
  createEngine,
  expand as expandFlow,
  validateSchema,
  type FormEngineSchema,
} from "../src";

// L4.3 (owner, 2026-12-12; REACT-16, REACT-23): a display field with
// `step: true` is a step of its own in conversational mode: it navigates,
// counts in progress, sits on the path, and is never validated. Welcome
// screens are steps unless they say otherwise.

const schema = (questions: unknown[], displayMode = "conversational") =>
  ({
    id: "p",
    version: "1.0.0",
    title: "P",
    submitAction: { type: "callback" },
    settings: { displayMode },
    sections: [{ id: "s", title: "S", questions }],
  }) as unknown as FormEngineSchema;

const welcome = {
  id: "hello",
  type: "welcome-screen",
  label: "Welcome",
  config: { type: "welcome-screen" },
};
const card = { id: "part2", type: "info_block", label: "Part 2", step: true };
const note = { id: "note", type: "info_block", label: "A note" };
const name = { id: "name", type: "short_text", label: "Name", required: true };
const age = { id: "age", type: "number", label: "Age" };

describe("presentation steps", () => {
  it("a welcome screen is the first step", () => {
    const engine = createEngine(schema([welcome, name]), { telemetry: false });
    expect(engine.getState().currentQuestionId).toBe("hello");
    expect(engine.getState().totalVisibleQuestions).toBe(2);
  });

  it("unless it says step: false", () => {
    const engine = createEngine(schema([{ ...welcome, step: false }, name]), { telemetry: false });
    expect(engine.getState().currentQuestionId).toBe("name");
  });

  it("step: true makes any display field a step, with no validation to pass", () => {
    const engine = createEngine(schema([name, card, age]), { telemetry: false });
    engine.setValue("name", "Ada");
    expect(engine.nextQuestion()).toBe(true);
    expect(engine.getState().currentQuestionId).toBe("part2");
    expect(engine.nextQuestion()).toBe(true);
    expect(engine.getState().currentQuestionId).toBe("age");
    expect(engine.prevQuestion()).toBe(true);
    expect(engine.getState().currentQuestionId).toBe("part2");
    expect(engine.getState().footprint).toEqual(["name", "part2", "age"]);
  });

  it("other display fields are not steps", () => {
    const engine = createEngine(schema([note, name, age]), { telemetry: false });
    expect(engine.getState().currentQuestionId).toBe("name");
    expect(engine.getState().totalVisibleQuestions).toBe(2);
  });

  it("a hidden presentation step is skipped", () => {
    const hidden = { ...card, showIf: { field: "name", operator: "eq", value: "x" } };
    const engine = createEngine(schema([name, hidden, age]), { telemetry: false });
    engine.setValue("name", "Ada");
    engine.nextQuestion();
    expect(engine.getState().currentQuestionId).toBe("age");
  });

  it("is rejected on an input field", () => {
    expect(() => validateSchema(schema([{ ...name, step: true }]))).toThrow(/step/);
  });

  it("survives the lean flow map", () => {
    const { flow, content } = compileFlow(schema([name, card, age]));
    const back = expandFlow(flow, content);
    expect(back.sections[0].questions[1]).toMatchObject({ id: "part2", step: true });
  });
});
