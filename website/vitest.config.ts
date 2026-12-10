import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["lib/**/*.test.ts"],
    // Telemetry is on by default under Node; our own runs must not count.
    env: { FIELDCRAFT_TELEMETRY_ENABLED: "false" },
  },
});
