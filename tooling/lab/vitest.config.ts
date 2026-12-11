import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { engineAlias, engineDefine } from "./engine-alias";

export default defineConfig({
  plugins: [react()],
  resolve: { alias: engineAlias },
  define: engineDefine,
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test-setup.ts"],
    include: ["src/**/*.test.{ts,tsx}"],
    // jsdom still looks like Node to core, so telemetry would default on.
    env: { FIELDCRAFT_TELEMETRY_ENABLED: "false" },
  },
});
