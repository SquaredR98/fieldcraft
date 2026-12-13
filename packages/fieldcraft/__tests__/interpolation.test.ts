import { describe, it, expect } from "vitest";
import {
  createEngine,
  escapeHtml,
  escapeMarkdown,
  textRefs,
  validateSchema,
  type FormEngineSchema,
} from "../src";

// L4.4 (owner, 2026-12-13; CORE-19): {{field}} in authored text says what
// the respondent answered or what the form worked out.

const schema = (questions: unknown[]) =>
  ({
    id: "i",
    version: "1.0.0",
    title: "I",
    submitAction: { type: "callback" },
    sections: [{ id: "s", title: "S", questions }],
  }) as unknown as FormEngineSchema;

const name = { id: "name", type: "short_text", label: "Name" };
const speed = {
  id: "speed",
  type: "single_select",
  label: "Speed",
  options: [
    { value: "std", label: "Standard" },
    { value: "exp", label: "Express" },
  ],
};
const extras = {
  id: "extras",
  type: "multi_select",
  label: "Extras",
  options: [
    { value: "gift", label: "Gift wrap" },
    { value: "note", label: "A note" },
  ],
};
const secret = {
  id: "secret",
  type: "short_text",
  label: "Secret",
  showIf: { field: "name", operator: "eq", value: "show" },
};

function engine(questions: unknown[] = [name, speed, extras, secret], options = {}) {
  return createEngine(schema(questions), { telemetry: false, ...options });
}

describe("engine.interpolate", () => {
  it("fills in an answer", () => {
    const e = engine();
    e.setValue("name", "Ada");
    expect(e.interpolate("Thanks, {{name}}.")).toBe("Thanks, Ada.");
  });

  it("shows a choice by its label, and several joined", () => {
    const e = engine();
    e.setValue("speed", "exp");
    e.setValue("extras", ["gift", "note"]);
    expect(e.interpolate("{{speed}} with {{extras}}")).toBe("Express with Gift wrap, A note");
  });

  it("uses the fallback, or nothing, when unanswered", () => {
    const e = engine();
    expect(e.interpolate("Hi {{name|there}}!")).toBe("Hi there!");
    expect(e.interpolate("Hi {{name}}!")).toBe("Hi !");
  });

  it("never shows a hidden field's answer", () => {
    const e = engine();
    e.setValue("name", "show");
    e.setValue("secret", "42");
    e.setValue("name", "hide");
    expect(e.interpolate("[{{secret|none}}]")).toBe("[none]");
  });

  it("tolerates spaces inside the braces", () => {
    const e = engine();
    e.setValue("name", "Ada");
    expect(e.interpolate("{{ name }}")).toBe("Ada");
  });

  it("escapes the value, never the authored text", () => {
    const e = engine();
    e.setValue("name", "**[click](https://x.y)**<b>");
    expect(e.interpolate("**Hi** {{name}}", { escape: escapeMarkdown })).toBe(
      "**Hi** \\*\\*\\[click\\]\\(https://x.y\\)\\*\\*\\<b\\>",
    );
    expect(e.interpolate("<p>{{name}}</p>", { escape: escapeHtml })).toBe(
      "<p>**[click](https://x.y)**&lt;b&gt;</p>",
    );
  });

  it("formats values your way", () => {
    const e = engine([name, { id: "price", type: "number", label: "Price" }], {
      formatValue: (value: unknown, field: { type: string }) =>
        field.type === "number" ? `$${Number(value).toFixed(2)}` : undefined,
    });
    e.setValue("price", 3);
    e.setValue("name", "Ada");
    expect(e.interpolate("{{name}} pays {{price}}")).toBe("Ada pays $3.00");
  });

  it("lists the fields a text names", () => {
    expect(textRefs("{{a}} and {{ b | x }} and {{a}}")).toEqual(["a", "b"]);
  });
});

describe("the schema check", () => {
  it("rejects a reference to a field the form does not have", () => {
    expect(() => validateSchema(schema([{ ...name, label: "Hi {{nobody}}" }]))).toThrow(/nobody/);
    expect(() =>
      validateSchema(
        schema([
          name,
          {
            id: "card",
            type: "info_block",
            label: "Card",
            config: { type: "info_block", content: "Bye {{ghost}}" },
          },
        ]),
      ),
    ).toThrow(/ghost/);
  });

  it("accepts references to fields that exist", () => {
    const withRef = schema([name, { ...speed, helpText: "For {{name}}" }]);
    expect(() => validateSchema(withRef)).not.toThrow();
  });
});
