import { defineConfig } from "tsup";

export default defineConfig({
  // The full package, /lean (runtime only, no zod), /data (reference lists)
  // and /adapters (each database client an optional peer, kept external).
  entry: {
    index: "src/index.ts",
    lean: "src/lean.ts",
    data: "src/data/index.ts",
    "adapters/index": "src/adapters/index.ts",
    "adapters/postgres": "src/adapters/postgres/index.ts",
    "adapters/supabase": "src/adapters/supabase/index.ts",
    "adapters/webhook": "src/adapters/webhook/index.ts",
  },
  format: ["cjs", "esm"],
  // Shared chunks: an app importing both entries gets one engine, not two.
  splitting: true,
  dts: true,
  sourcemap: true,
  clean: true,
  outDir: "dist",
});
