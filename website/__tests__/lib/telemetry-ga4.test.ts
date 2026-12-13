import { describe, it, expect } from "vitest";
import type { FormEngineSchema } from "@squaredr/fieldcraft-core";
// Core's real event builder, so these tests break if the wire format moves.
import { collectTelemetryData } from "../../../packages/core-old/src/engine/telemetry";
import { isPlausibleTelemetry, toGa4Payload } from "../../lib/telemetry-ga4";

const plain = {
  id: "plain",
  version: "1.0.0",
  title: "Plain",
  submitAction: { type: "callback" },
  sections: [{ id: "s", title: "S", questions: [{ id: "q", type: "short_text", label: "Q" }] }],
} as FormEngineSchema;

const featureful = {
  ...plain,
  id: "featureful",
  settings: { allowDraftSave: true },
  sections: [
    {
      id: "s",
      title: "S",
      questions: [
        { id: "a", type: "number", label: "A" },
        {
          id: "b",
          type: "short_text",
          label: "B",
          showIf: { field: "a", operator: "gt", value: 1 },
        },
        { id: "c", type: "calculated", label: "C", config: { type: "calculated", expression: "{a} * 2" } },
      ],
    },
  ],
} as FormEngineSchema;

const params = (event: unknown) => toGa4Payload(event as never).events[0].params;

describe("toGa4Payload", () => {
  it("reports the feature flags core actually sends", () => {
    const p = params(collectTelemetryData(featureful));

    expect(p.uses_conditions).toBe("true");
    expect(p.uses_computed).toBe("true");
    expect(p.uses_drafts).toBe("true");
  });

  it("reports false for features a schema does not use", () => {
    const p = params(collectTelemetryData(plain));

    expect(p.uses_conditions).toBe("false");
    expect(p.uses_computed).toBe("false");
  });

  it("sends exactly the fields the privacy policy lists, keyed by the hashed id", () => {
    const event = collectTelemetryData(featureful);
    const payload = toGa4Payload(event);

    expect(payload.client_id).toBe(event.schemaId);
    expect(payload.client_id).toMatch(/^fc_/);
    expect(Object.keys(payload.events[0].params).sort()).toEqual(
      [
        "core_version",
        "engagement_time_msec",
        "field_count_bucket",
        "runtime",
        "schema_valid",
        "section_count",
        "uses_computed",
        "uses_conditions",
        "uses_drafts",
      ].sort(),
    );
  });

  it("buckets the field count instead of sending it raw", () => {
    expect(params(collectTelemetryData(featureful)).field_count_bucket).toBe("1-5");
  });

  it("treats a flag that is not a real boolean as false", () => {
    const event = { ...collectTelemetryData(plain), usesConditions: "true" };

    expect(params(event).uses_conditions).toBe("false");
  });
});

describe("isPlausibleTelemetry", () => {
  it("accepts an event produced by core", () => {
    expect(isPlausibleTelemetry({ ...collectTelemetryData(featureful) })).toBe(true);
  });

  it.each([
    ["a missing schemaId", { schemaId: "" }],
    ["a version that is not semver", { coreVersion: "latest" }],
    ["an implausible field count", { fieldCount: 5000 }],
    ["an unknown runtime", { runtime: "toaster" }],
  ])("rejects %s", (_label, override) => {
    expect(isPlausibleTelemetry({ ...collectTelemetryData(plain), ...override })).toBe(false);
  });

  it.each([
    ["null", null],
    ["an array", []],
    ["a number", 42],
    ["a string", "event"],
  ])("rejects JSON that parses to %s instead of throwing", (_label, body) => {
    expect(isPlausibleTelemetry(body)).toBe(false);
  });
});
