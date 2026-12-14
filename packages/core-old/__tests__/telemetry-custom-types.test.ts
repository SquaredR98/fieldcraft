import { readFileSync } from "node:fs";
import { describe, it, expect } from "vitest";
import { collectTelemetryData } from "../src/engine/telemetry";
import type { FormEngineSchema } from "../src/types/schema";

// Found 2026-12-14: telemetry counted field types by name, so a custom type
// ("acme_salary_band") was sent as written. Built-in names are counted; every
// other type is counted under "custom".

const registry = readFileSync(
  new URL("../../react-old/src/registry/default-registry.ts", import.meta.url),
  "utf8",
);
const builtIn = [
  ...registry.slice(registry.indexOf("defaultRegistry")).matchAll(/^\s+"?([a-z_-]+)"?:\s/gm),
].map((m) => m[1]!);

const schema = (types: string[]): FormEngineSchema =>
  ({
    id: "t",
    version: "1",
    title: "T",
    submitAction: { type: "callback" },
    sections: [
      {
        id: "s",
        title: "S",
        questions: types.map((type, i) => ({ id: `q${i}`, type, label: "Q" })),
      },
    ],
  }) as FormEngineSchema;

describe("telemetry field types", () => {
  it("names every built-in type, and no custom one", () => {
    const { fieldTypes } = collectTelemetryData(
      schema([...builtIn, "acme_salary_band", "x_secret"]),
    );
    expect(builtIn.length).toBe(44);
    expect(Object.keys(fieldTypes).sort()).toEqual([...builtIn, "custom"].sort());
    expect(fieldTypes.custom).toBe(2);
  });
});
