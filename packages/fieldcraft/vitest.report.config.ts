import { defineConfig } from "vitest/config";

// pnpm size-report: prints size figures. Kept out of `pnpm test` so reports
// never count as tests.
export default defineConfig({
  test: {
    include: ["bench/**/*.report.ts"],
    env: { FIELDCRAFT_TELEMETRY_ENABLED: "false" },
  },
});
