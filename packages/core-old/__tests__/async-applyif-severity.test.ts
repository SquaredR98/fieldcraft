import { describe, expect, it, vi } from "vitest";
import { createEngine } from "../src/engine/create-engine";
import type { FormEngineSchema } from "../src/types/schema";
import type { ValidationRule } from "../src/types/validation";

const form = (rule: ValidationRule) =>
  ({
    id: "async-rules",
    version: "1.0.0",
    title: "Async rules",
    submitAction: { type: "callback" },
    settings: { displayMode: "classic" },
    sections: [
      {
        id: "s",
        title: "S",
        questions: [
          {
            id: "kind",
            type: "single_select",
            label: "Kind",
            options: [
              { value: "new", label: "New" },
              { value: "existing", label: "Existing" },
            ],
          },
          { id: "username", type: "short_text", label: "Username", validation: [rule] },
        ],
      },
    ],
  }) as unknown as FormEngineSchema;

const taken = vi.fn(async (v: unknown) => (v === "taken" ? "Already taken" : null));

function make(rule: ValidationRule) {
  taken.mockClear();
  return createEngine(form(rule), {
    telemetry: false,
    onSubmit: () => {},
    asyncValidators: { unique: taken },
  });
}

describe("async rules and applyIf", () => {
  const rule: ValidationRule = {
    type: "async",
    endpoint: "unique",
    applyIf: { field: "kind", operator: "eq", value: "new" },
  };

  it("skip the request while the condition is false", async () => {
    const engine = make(rule);
    engine.setValue("kind", "existing");
    engine.setValue("username", "taken");
    const result = await engine.submit();
    expect(taken).not.toHaveBeenCalled();
    expect(result.success).toBe(true);
  });

  it("run, and block, once it is true", async () => {
    const engine = make(rule);
    engine.setValue("kind", "new");
    engine.setValue("username", "taken");
    const result = await engine.submit();
    expect(taken).toHaveBeenCalled();
    expect(result.success).toBe(false);
  });
});

describe("async rules and severity", () => {
  const rule: ValidationRule = { type: "async", endpoint: "unique", severity: "warning" };

  it("a warning does not block submit", async () => {
    const engine = make(rule);
    engine.setValue("username", "taken");
    const result = await engine.submit();
    expect(result.success).toBe(true);
  });

  it("a warning found on blur becomes a notice, not an error", async () => {
    const engine = make(rule);
    engine.setValue("username", "taken");
    engine.touchField("username");
    await vi.waitFor(() =>
      expect(engine.getState().notices.username).toEqual([{ message: "Already taken", severity: "warning" }]),
    );
    expect(engine.getState().errors.username ?? []).toEqual([]);
  });
});
