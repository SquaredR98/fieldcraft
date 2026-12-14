import { defineConfig } from "vitest/config";
import pkg from "./package.json";

export default defineConfig({
  define: { __PKG_VERSION__: JSON.stringify(pkg.version) },
  test: {
    // Telemetry is on by default under Node; our own runs must not count.
    env: { FIELDCRAFT_TELEMETRY_ENABLED: "false" },
  },
});
