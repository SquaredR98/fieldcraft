import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // Telemetry is on by default under Node; our own runs must not count.
    env: { FIELDCRAFT_TELEMETRY_ENABLED: "false" },
  },
});
