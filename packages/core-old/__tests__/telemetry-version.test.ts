import { readFileSync } from "node:fs";
import { describe, it, expect } from "vitest";
import { collectTelemetryData } from "../src/engine/telemetry";
import type { FormEngineSchema } from "../src/types/schema";

// The reported version comes from package.json at build time. A hardcoded
// copy drifted twice, so this ties the two together.
const pkgPath = new URL("../package.json", import.meta.url);
const pkg = JSON.parse(readFileSync(pkgPath, "utf8")) as { version: string };

const schema: FormEngineSchema = {
  id: "version",
  version: "1.0.0",
  title: "Version",
  submitAction: { type: "callback" },
  sections: [{ id: "s", title: "S", questions: [{ id: "q", type: "short_text", label: "Q" }] }],
};

describe("telemetry coreVersion", () => {
  it("reports this package's version", () => {
    expect(collectTelemetryData(schema).coreVersion).toBe(pkg.version);
  });
});
