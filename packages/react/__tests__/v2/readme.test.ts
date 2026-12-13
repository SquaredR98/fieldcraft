import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { compile, createEngine, validateSchema, type FormEngineSchema } from "@squaredr/fieldcraft";
import * as react from "../../src";
import * as messages from "../../src/messages";
import { defaultRegistry } from "../../src/registry/default-registry";

// The package README is the first thing a developer copies from. Its example
// must run, every /react name it imports must exist, and its counts must be
// the registry's.

// Vitest runs from this package's root; jsdom makes import.meta.url non-file.
const readme = readFileSync(resolve(process.cwd(), "../fieldcraft/README.md"), "utf8")
  // A Windows checkout (autocrlf) has CRLF line endings.
  .replace(/\r\n/g, "\n");

const exampleSchema = (): FormEngineSchema => {
  const block = /```json\n([\s\S]*?)```/.exec(readme);
  if (!block) throw new Error("README has no json example");
  return JSON.parse(block[1]) as FormEngineSchema;
};

describe("packages/fieldcraft/README.md", () => {
  it("its example schema validates, runs and compiles", () => {
    const schema = exampleSchema();
    expect(() => validateSchema(schema)).not.toThrow();

    const engine = createEngine(schema, { telemetry: false });
    engine.setValue("name", "Ada");
    expect(engine.getState().values.name).toBe("Ada");

    const { flow, content } = compile(schema);
    expect(flow).toBeTruthy();
    expect(content).toBeTruthy();
  });

  it("imports only names that @squaredr/fieldcraft/react exports", () => {
    const imports = [...readme.matchAll(/import \{([^}]+)\} from "@squaredr\/fieldcraft\/react"/g)];
    const names = imports.flatMap((m) =>
      m[1]
        .split(",")
        .map((n) => n.trim())
        .filter(Boolean),
    );
    const mentioned = ["useStepUrl", "useContentStatus", "StepPlaceholder", "FormEngineRenderer"];

    expect(names.length).toBeGreaterThan(0);
    for (const name of [...names, ...mentioned]) {
      expect(react, name).toHaveProperty(name);
    }
  });

  it("imports only names that /react/messages exports", () => {
    const imports = [
      ...readme.matchAll(/import \{([^}]+)\} from "@squaredr\/fieldcraft\/react\/messages"/g),
    ];
    const names = imports.flatMap((m) =>
      m[1]
        .split(",")
        .map((n) => n.trim())
        .filter(Boolean),
    );
    for (const name of [...names, "useMessages", "defaultMessages", "fieldMessages"]) {
      expect(messages, name).toHaveProperty(name);
    }
  });

  it("names every layout preset", () => {
    for (const name of Object.keys(react.layouts)) {
      expect(readme, name).toContain(`| \`${name}\``);
    }
  });

  it("states the registry's counts", () => {
    const types = Object.keys(defaultRegistry);
    // A display type is one the validator refuses `required` on, as the README says.
    const display = types.filter((type) => {
      const schema = exampleSchema();
      schema.sections[0].questions = [{ id: "q", type, label: "Q", required: true } as never];
      try {
        validateSchema(schema);
        return false;
      } catch (error) {
        return String(error).includes(`type "${type}" is a non-input field`);
      }
    });

    expect(readme).toContain(`The registry has ${types.length} field types`);
    expect(readme).toContain(
      `${types.length - display.length} inputs, and ${display.length} that only display`,
    );
  });
});
