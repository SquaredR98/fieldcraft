import { defineConfig } from "vitest/config";
import core from "../packages/core-old/package.json";

export default defineConfig({
  // The telemetry test runs core's source, which reads its version from this
  // build-time value (unset, it reports "dev", which the endpoint rejects).
  define: { __PKG_VERSION__: JSON.stringify(core.version) },
  test: {
    name: "lib",
    include: ["__tests__/lib/**/*.test.ts", "__tests__/utils/**/*.test.ts"],
    // Telemetry is on by default under Node; our own runs must not count.
    env: { FIELDCRAFT_TELEMETRY_ENABLED: "false" },
  },
});
