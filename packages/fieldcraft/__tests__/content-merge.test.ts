import { describe, it, expect, vi } from "vitest";
import type { FormEngineSchema } from "../src";
import { createFlowEngine, FlowInputError } from "../src/engine/create-flow-engine";
import { compile, type ContentPack } from "../src/flow";

// The lean path starts with no text and receives it step by step. addContent
// merges a (partial) content pack into the running engine: text appears, the
// engine's state and the identity of its question objects do not change.

const schema = {
  id: "merge",
  version: "1.0.0",
  title: "Form title",
  submitAction: { type: "callback" },
  settings: { displayMode: "conversational" },
  sections: [
    {
      id: "s1",
      title: "About you",
      questions: [
        {
          id: "name",
          type: "short_text",
          label: "Your name",
          required: true,
          validation: [{ type: "minLength", value: 2, message: "Two letters, please" }],
        },
        {
          id: "tier",
          type: "single_select",
          label: "Which tier?",
          options: [
            { value: "basic", label: "Basic" },
            { value: "pro", label: "Pro" },
          ],
        },
      ],
    },
    { id: "s2", title: "Wrap up", questions: [{ id: "done", type: "short_text", label: "Done?" }] },
  ],
} as unknown as FormEngineSchema;

const { flow, content } = compile(schema);
const options = { telemetry: false };

/** A pack holding only some questions (and optionally some sections). */
function partial(ids: string[], sections: string[] = []): ContentPack {
  return {
    ...content,
    items: Object.fromEntries(ids.map((id) => [id, content.items[id]])),
    sections: Object.fromEntries(sections.map((id) => [id, content.sections[id]])),
  };
}

describe("addContent", () => {
  it("starts with no text", () => {
    const engine = createFlowEngine({ flow }, options);

    expect(engine.getQuestionById("name")?.label).toBe("");
    expect(engine.hasContent("name")).toBe(false);
  });

  it("fills the text of the steps it is given, and only those", () => {
    const engine = createFlowEngine({ flow }, options);

    engine.addContent(partial(["name"]));

    expect(engine.getQuestionById("name")?.label).toBe("Your name");
    expect(engine.getQuestionById("tier")?.label).toBe("");
    expect(engine.hasContent("name")).toBe(true);
    expect(engine.hasContent("tier")).toBe(false);
  });

  it("accumulates across calls", () => {
    const engine = createFlowEngine({ flow }, options);

    engine.addContent(partial(["name"]));
    engine.addContent(partial(["tier"]));

    expect(engine.getQuestionById("name")?.label).toBe("Your name");
    expect(engine.getQuestionById("tier")?.options?.map((o) => o.label)).toEqual(["Basic", "Pro"]);
  });

  it("brings in section titles and root text", () => {
    const engine = createFlowEngine({ flow }, options);

    engine.addContent(partial([], ["s2"]));

    expect(engine.getSectionById("s2")?.title).toBe("Wrap up");
    expect(engine.getSchema().title).toBe("Form title");
  });

  it("with everything, the engine's form equals the original", () => {
    const engine = createFlowEngine({ flow }, options);

    engine.addContent(content);

    expect(engine.getSchema()).toEqual(schema);
  });
});

describe("addContent leaves the engine's state alone", () => {
  it("keeps values, position and footprint", () => {
    const engine = createFlowEngine({ flow }, options);
    engine.setValue("name", "Ada");
    engine.nextQuestion();
    const before = engine.getState();

    engine.addContent(content);
    const after = engine.getState();

    expect(after.values).toEqual(before.values);
    expect(after.currentQuestionId).toBe(before.currentQuestionId);
    expect(after.footprint).toEqual(before.footprint);
  });

  it("updates question objects in place, so the engine's own references see the text", () => {
    const engine = createFlowEngine({ flow }, options);
    const question = engine.getQuestionById("name");

    engine.addContent(content);

    expect(engine.getQuestionById("name")).toBe(question);
    expect(question?.label).toBe("Your name");
  });

  it("uses the loaded validation message for the next error", () => {
    const engine = createFlowEngine({ flow }, options);
    engine.addContent(partial(["name"]));

    engine.setValue("name", "A");

    expect(engine.getState().errors.name).toContain("Two letters, please");
  });
});

describe("addContent notifies, and refuses bad content", () => {
  it("tells listeners which ids arrived, until they unsubscribe", () => {
    const engine = createFlowEngine({ flow }, options);
    const listener = vi.fn();
    const off = engine.onContentChange(listener);

    engine.addContent(partial(["name", "tier"], ["s1"]));
    off();
    engine.addContent(partial(["done"]));

    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenCalledWith(["s1", "name", "tier"]);
  });

  it("rejects content for another version and changes nothing", () => {
    const engine = createFlowEngine({ flow }, options);

    expect(() => engine.addContent({ ...content, sv: "9.9.9" })).toThrow(FlowInputError);
    expect(engine.getQuestionById("name")?.label).toBe("");
  });

  it("rejects hostile content", () => {
    const engine = createFlowEngine({ flow }, options);
    const hostile = '"l":"x","x":{"__proto__":{"p":1}}';
    const raw = JSON.stringify(content).replace('"l":"Your name"', hostile);

    expect(() => engine.addContent(JSON.parse(raw))).toThrow(/forbidden key/);
    expect(({} as Record<string, unknown>).p).toBeUndefined();
  });
});
