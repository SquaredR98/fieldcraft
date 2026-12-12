import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  createEngine,
  defaultValidationMessages,
  formatMessage,
  type FormEngineSchema,
  type ValidationMessagesInput,
} from "../src";

// Control pass C1b (owner, 2026-12-12): the engine's validation text can be
// changed or translated as a whole, not only rule by rule in the schema.

function engineWith(
  messages?: ValidationMessagesInput,
  rules: unknown[] = [{ type: "minLength", value: 3 }],
) {
  const schema = {
    id: "v",
    version: "1.0.0",
    title: "V",
    submitAction: { type: "callback" },
    sections: [
      {
        id: "s",
        title: "S",
        questions: [
          { id: "name", type: "short_text", label: "Name", required: true, validation: rules },
          {
            id: "own",
            type: "short_text",
            label: "Own",
            validation: [{ type: "minLength", value: 3, message: "Schema text" }],
          },
        ],
      },
    ],
  } as unknown as FormEngineSchema;
  return createEngine(schema, { telemetry: false, messages });
}

function errorsFor(
  messages: ValidationMessagesInput | undefined,
  id: string,
  value: unknown,
  rules?: unknown[],
) {
  const engine = engineWith(messages, rules);
  engine.setValue(id, value);
  engine.touchField(id);
  return engine.getState().errors[id] ?? [];
}

describe("validation messages", () => {
  it("default to English", () => {
    expect(errorsFor(undefined, "name", "")).toEqual(["This field is required"]);
    expect(errorsFor(undefined, "name", "ab")).toEqual(["Must be at least 3 characters"]);
  });

  it("take some keys, with placeholders", () => {
    const messages = { required: "Pflichtfeld", minLength: "Mindestens {min} Zeichen" };
    expect(errorsFor(messages, "name", "")).toEqual(["Pflichtfeld"]);
    expect(errorsFor(messages, "name", "ab")).toEqual(["Mindestens 3 Zeichen"]);
  });

  it("take a function per key", () => {
    expect(errorsFor({ minLength: ({ min }) => `${min}+` }, "name", "ab")).toEqual(["3+"]);
  });

  it("take one function for a translation library, falling back where it returns nothing", () => {
    const messages: ValidationMessagesInput = (key, vars) =>
      key === "minLength" ? `fr:${vars?.min}` : undefined;
    expect(errorsFor(messages, "name", "ab")).toEqual(["fr:3"]);
    expect(errorsFor(messages, "name", "")).toEqual(["This field is required"]);
  });

  it("lose to a rule's own message in the schema", () => {
    expect(errorsFor({ minLength: "Engine text" }, "own", "ab")).toEqual(["Schema text"]);
  });

  it("cover the variants a rule has", () => {
    const messages = { dateAfter: "after {min}", minSelections: "pick {min}" };
    expect(
      errorsFor(messages, "name", "2020-01-01", [{ type: "date", min: "2021-01-01" }]),
    ).toEqual(["after 2021-01-01"]);
  });

  it("format placeholders and leave unknown ones as written", () => {
    expect(formatMessage("{a} and {b}", { a: 1 })).toBe("1 and {b}");
  });
});

describe("no built-in validation English outside the defaults", () => {
  const files = ["validators/built-in.ts", "engine/validation-runner.ts"].map((f) =>
    readFileSync(resolve(__dirname, "../src", f), "utf8"),
  );
  const literals = Object.entries(defaultValidationMessages)
    .filter(([, value]) => typeof value === "string")
    .flatMap(([key, value]) =>
      (value as string).split(/\{\w+\}/).map((part) => [key, part.trim()] as const),
    )
    .filter(([, part]) => part.includes(" ") && part.length >= 8);

  it.each(literals)("%s: %j is not hard-coded", (_, part) => {
    expect(files.some((text) => text.includes(part))).toBe(false);
  });
});
