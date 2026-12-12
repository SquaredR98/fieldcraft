import { describe, it, expect } from "vitest";
import { createEngine, type FormEngineSchema, type FormState } from "@squaredr/fieldcraft";
import { describeChange } from "@/utils/playground/changes";


const checkout = (displayMode: "stepped" | "conversational" = "stepped") =>
  ({
    id: "checkout",
    version: "1.0.0",
    title: "Checkout",
    submitAction: { type: "callback" },
    settings: { displayMode },
    sections: [
      {
        id: "about",
        title: "About you",
        questions: [{ id: "name", type: "short_text", label: "Full name", required: true }],
      },
      {
        id: "order",
        title: "Buying for",
        questions: [
          {
            id: "buyer",
            type: "single_select",
            label: "Who is this order for?",
            options: [
              { value: "self", label: "Myself" },
              { value: "business", label: "My business" },
            ],
          },
        ],
      },
      {
        id: "company",
        title: "Company",
        showIf: { field: "buyer", operator: "eq", value: "business" },
        questions: [{ id: "company", type: "short_text", label: "Company name" }],
      },
      { id: "review", title: "Review", questions: [{ id: "notes", type: "long_text", label: "Notes" }] },
    ],
  }) as unknown as FormEngineSchema;

function run(schema = checkout()) {
  const engine = createEngine(schema, { telemetry: false, onSubmit: () => {} });
  let before: FormState = engine.getState();
  /** Do something, and return what changed. */
  const act = (fn: () => unknown) => {
    fn();
    const after = engine.getState();
    const changes = describeChange(schema, before, after);
    before = after;
    return changes;
  };
  return { engine, act, schema };
}

describe("describeChange", () => {
  it("nothing changed: nothing to say", () => {
    const { engine, act } = run();
    expect(act(() => engine.getState())).toEqual([]);
  });

  it("an answer", () => {
    const { engine, act } = run();
    const [change] = act(() => engine.setValue("name", "Priya"));
    expect(change).toMatchObject({
      kind: "value",
      key: "value:name",
      call: 'setValue("name", "Priya")',
      note: "Full name",
      plain: "Answered “Full name”.",
    });
  });

  it("Next, then Back", () => {
    const { engine, act } = run();
    act(() => engine.setValue("name", "Priya"));
    expect(act(() => engine.nextSection())).toContainEqual(
      expect.objectContaining({
        kind: "step",
        call: "nextSection()",
        note: "About you → Buying for",
        plain: "Moved on to “Buying for”.",
      }),
    );
    expect(act(() => engine.prevSection())).toContainEqual(
      expect.objectContaining({
        kind: "step",
        call: "prevSection()",
        note: "Buying for → About you",
        plain: "Went back to “About you”. Your answers stay where you left them.",
      }),
    );
  });

  it("a jump to a step on the path", () => {
    const { engine, act } = run();
    act(() => engine.setValue("name", "Priya"));
    act(() => engine.nextSection());
    act(() => engine.setValue("buyer", "self"));
    act(() => engine.nextSection());
    expect(act(() => engine.goToStep("about"))).toContainEqual(
      expect.objectContaining({ kind: "step", call: 'goToStep("about")', note: "Review → About you" }),
    );
  });

  it("a step joins the path, and leaves it", () => {
    const { engine, act } = run();
    // Company is hidden until buyer is business.
    expect(act(() => engine.setValue("buyer", "business"))).toContainEqual(
      expect.objectContaining({
        kind: "path",
        note: "“Company” joined the path",
        plain: "“Company” joined the path.",
      }),
    );
    expect(act(() => engine.setValue("buyer", "self"))).toContainEqual(
      expect.objectContaining({
        kind: "path",
        note: "“Company” left the path",
        plain: "“Company” left the path. Its answers are kept, but they won't be sent.",
      }),
    );
  });

  it("Next blocked by a required answer", () => {
    const { engine, act } = run();
    const changes = act(() => engine.nextSection());
    expect(changes.find((c) => c.kind === "step")).toBeUndefined();
    expect(changes).toContainEqual(
      expect.objectContaining({
        kind: "check",
        note: "“Full name” needs fixing",
        plain: "“Full name” needs an answer before you can go on.",
      }),
    );
  });

  it("submit", async () => {
    const { engine, schema } = run();
    engine.setValue("name", "Priya");
    engine.setValue("buyer", "self");
    const before = engine.getState();
    await engine.submit();
    expect(describeChange(schema, before, engine.getState())).toContainEqual(
      expect.objectContaining({ kind: "submit", call: "submit()" }),
    );
  });

  it("conversational mode moves question by question", () => {
    const { engine, act } = run(checkout("conversational"));
    act(() => engine.setValue("name", "Priya"));
    expect(act(() => engine.nextQuestion())).toContainEqual(
      expect.objectContaining({
        kind: "step",
        call: "nextQuestion()",
        note: "Full name → Who is this order for?",
        plain: "Moved on to “Who is this order for?”.",
      }),
    );
  });
});
