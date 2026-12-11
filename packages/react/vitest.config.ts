import { defineConfig } from "vitest/config";
import path from "path";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
      // The 2.0 engine from source, not dist: tests never run on a stale build.
      "@squaredr/fieldcraft": path.resolve(__dirname, "../fieldcraft/src/index.ts"),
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
