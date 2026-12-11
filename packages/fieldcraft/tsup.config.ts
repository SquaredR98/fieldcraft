import { defineConfig } from "tsup";

export default defineConfig({
  // Two entries: the full package, and /lean (runtime only, no zod).
  entry: ["src/index.ts", "src/lean.ts"],
  format: ["cjs", "esm"],
  // Shared chunks: an app importing both entries gets one engine, not two.
  splitting: true,
  dts: true,
  sourcemap: true,
  clean: true,
  outDir: "dist",
});
