import { defineConfig } from "tsup";

export default defineConfig({
  // The full package, /lean (runtime only, no zod) and /data (reference lists).
  entry: { index: "src/index.ts", lean: "src/lean.ts", data: "src/data/index.ts" },
  format: ["cjs", "esm"],
  // Shared chunks: an app importing both entries gets one engine, not two.
  splitting: true,
  dts: true,
  sourcemap: true,
  clean: true,
  outDir: "dist",
});
