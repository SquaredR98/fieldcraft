import { defineConfig } from "vitest/config";
import path from "path";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
  test: {
    environment: "jsdom",
    globals: true,
    // jsdom still looks like Node to core, so telemetry would default on.
    env: { FIELDCRAFT_TELEMETRY_ENABLED: "false" },
    setupFiles: ["./vitest.setup.ts"],
  },
});
