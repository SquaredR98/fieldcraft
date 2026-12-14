import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// Windows: a lower-case drive letter loads React twice (vitest-dev/vitest#5251).
if (/^[a-z]:/.test(process.cwd())) process.chdir(process.cwd()[0].toUpperCase() + process.cwd().slice(1));

const at = (path: string) => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
  plugins: [react()],
  resolve: {
    dedupe: ["react", "react-dom"],
    alias: [
      { find: /^@\/(.*)$/, replacement: at("./$1") },
      { find: /^@squaredr\/fieldcraft$/, replacement: at("../packages/fieldcraft/src/index.ts") },
      { find: /^@squaredr\/fieldcraft\/react$/, replacement: at("../packages/react/src/index.ts") },
      {
        find: /^@squaredr\/fieldcraft\/react\/fields$/,
        replacement: at("../packages/react/src/fields.ts"),
      },
    ],
  },
  test: {
    name: "playground",
    environment: "jsdom",
    setupFiles: ["./vitest.playground.setup.ts"],
    include: ["__tests__/playground/**/*.test.{ts,tsx}", "__tests__/shared/**/*.test.{ts,tsx}", "__tests__/docs/**/*.test.{ts,tsx}"],
    css: false,
    env: { FIELDCRAFT_TELEMETRY_ENABLED: "false" },
  },
});
