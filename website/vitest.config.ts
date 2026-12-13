import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    name: "lib",
    include: ["__tests__/lib/**/*.test.ts", "__tests__/utils/**/*.test.ts"],
    // Telemetry is on by default under Node; our own runs must not count.
    env: { FIELDCRAFT_TELEMETRY_ENABLED: "false" },
  },
});
