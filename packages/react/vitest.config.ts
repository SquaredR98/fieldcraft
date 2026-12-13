import { defineConfig } from "vitest/config";
import path from "path";

// Windows: a lower-case drive letter loads React twice (vitest-dev/vitest#5251).
if (/^[a-z]:/.test(process.cwd())) process.chdir(process.cwd()[0].toUpperCase() + process.cwd().slice(1));

export default defineConfig({
  resolve: {
    alias: [
      { find: /^@\//, replacement: `${path.resolve(__dirname, "src")}/` },
      // The 2.0 engine from source, not dist: tests never run on a stale build.
      { find: /^@squaredr\/fieldcraft\/templates$/, replacement: path.resolve(__dirname, "../fieldcraft/src/templates/index.ts") },
      { find: /^@squaredr\/fieldcraft\/data$/, replacement: path.resolve(__dirname, "../fieldcraft/src/data/index.ts") },
      { find: /^@squaredr\/fieldcraft$/, replacement: path.resolve(__dirname, "../fieldcraft/src/index.ts") },
    ],
  },
  test: {
    environment: "jsdom",
    globals: true,
    // jsdom still looks like Node to core, so telemetry would default on.
    env: { FIELDCRAFT_TELEMETRY_ENABLED: "false" },
    setupFiles: ["./vitest.setup.ts"],
  },
});
