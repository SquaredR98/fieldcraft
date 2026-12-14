import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";
import engine from "../packages/fieldcraft/package.json";

export default defineConfig({
  // The route handlers under test import with "@/", as the app does.
  resolve: { alias: [{ find: /^@\/(.*)$/, replacement: fileURLToPath(new URL("./$1", import.meta.url)) }] },
  // The telemetry test runs the engine's source, which reads its version from this
  // build-time value (unset, it reports "dev", which the endpoint rejects).
  define: { __PKG_VERSION__: JSON.stringify(engine.version) },
  test: {
    name: "lib",
    include: ["__tests__/lib/**/*.test.ts", "__tests__/utils/**/*.test.ts"],
    // Telemetry is on by default under Node; our own runs must not count.
    env: { FIELDCRAFT_TELEMETRY_ENABLED: "false" },
  },
});
