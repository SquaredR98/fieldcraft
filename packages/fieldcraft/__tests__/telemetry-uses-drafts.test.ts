import { describe, it, expect } from "vitest";
import { collectTelemetryData } from "../src/engine/telemetry";
import type { FormEngineSchema } from "../src/types/schema";
import type { DraftAdapter } from "../src/types/adapters";

// `usesDrafts` answers "did the developer choose drafts?" Drafts are available
// unless disabled, so availability alone is near-universal and says nothing.
// A developer who only calls saveDraft() by hand is not counted: telemetry is
// sent at createEngine(), before any such call. That errs low, never high.

function schema(settings?: FormEngineSchema["settings"]): FormEngineSchema {
  return {
    id: "drafts",
    version: "1.0.0",
    title: "Drafts",
    submitAction: { type: "callback" },
    settings,
    sections: [{ id: "s", title: "S", questions: [{ id: "q", type: "short_text", label: "Q" }] }],
  };
}

const adapter = {} as DraftAdapter;

describe("telemetry usesDrafts", () => {
  it("is false for a form that configures nothing", () => {
    expect(collectTelemetryData(schema()).usesDrafts).toBe(false);
  });

  it("is true when the schema opts in with allowDraftSave: true", () => {
    expect(collectTelemetryData(schema({ allowDraftSave: true })).usesDrafts).toBe(true);
  });

  it("is true when an auto-save interval is set", () => {
    expect(collectTelemetryData(schema(), { autoSaveIntervalMs: 5000 }).usesDrafts).toBe(true);
  });

  it("is true when a draft adapter is supplied", () => {
    expect(collectTelemetryData(schema(), { draftAdapter: adapter }).usesDrafts).toBe(true);
  });

  it("is false when drafts are disabled, whatever else is configured", () => {
    const data = collectTelemetryData(schema({ allowDraftSave: false }), {
      autoSaveIntervalMs: 5000,
      draftAdapter: adapter,
    });

    expect(data.usesDrafts).toBe(false);
  });

  it("does not count an auto-save interval of zero", () => {
    expect(collectTelemetryData(schema(), { autoSaveIntervalMs: 0 }).usesDrafts).toBe(false);
  });

  it("ignores the never-implemented enableDraftSaving key", () => {
    const legacy = schema({ enableDraftSaving: true } as never);

    expect(collectTelemetryData(legacy).usesDrafts).toBe(false);
  });
});
