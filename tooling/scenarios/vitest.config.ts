import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // Backstop: the runner already passes `telemetry: false` to every engine.
    env: { FIELDCRAFT_TELEMETRY_ENABLED: "false" },
  },
});
