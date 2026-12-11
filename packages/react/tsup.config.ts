import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { defineConfig } from "tsup";

// Builds this source into @squaredr/fieldcraft as its /react subpath
// (packages/fieldcraft/dist/react). Run by the engine package's build, after
// its own tsup step: `pnpm --filter @squaredr/fieldcraft-react-src build:package`.
const fieldcraft = JSON.parse(readFileSync("../fieldcraft/package.json", "utf8")) as {
  version: string;
};

const OUT = "../fieldcraft/dist/react";
const DIRECTIVE = '"use client";';

/**
 * Put "use client" first in each output file. It goes at the start of the
 * existing first line, not on a new one, so every source map line still
 * points where it should.
 */
async function markClientComponents(): Promise<void> {
  for (const file of readdirSync(OUT).filter((f) => /\.(mjs|js)$/.test(f))) {
    const path = join(OUT, file);
    const code = readFileSync(path, "utf8");
    if (!code.startsWith(DIRECTIVE)) {
      writeFileSync(path, DIRECTIVE + code);
    }
  }
}

export default defineConfig({
  entry: { index: "src/index.ts" },
  outDir: OUT,
  format: ["esm", "cjs"],
  // The same extensions as the rest of @squaredr/fieldcraft.
  outExtension: ({ format }) => ({ js: format === "esm" ? ".mjs" : ".js" }),
  dts: true,
  sourcemap: true,
  // Drops unused code the bundler alone keeps: about 4 KB gzipped here.
  treeshake: true,
  // Only dist/react: the engine's own output sits beside it.
  clean: true,
  // Client components, marked after the build: tree-shaking (rollup) strips
  // module directives, so a banner would not survive. Only this entry: the
  // engine entries stay server-safe.
  onSuccess: markClientComponents,
  // The engine is imported by name, so an app gets one engine, not a bundled
  // second copy. React and the rest are the app's (optional peers).
  external: ["@squaredr/fieldcraft", "react", "react-dom", "radix-ui", "dompurify"],
  define: { __PKG_VERSION__: JSON.stringify(fieldcraft.version) },
});
