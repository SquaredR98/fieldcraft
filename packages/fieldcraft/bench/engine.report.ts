import { it } from "vitest";
import { gzipSync } from "node:zlib";
import { fileURLToPath } from "node:url";
import { performance } from "node:perf_hooks";
import { createEngine } from "../src/engine/create-engine";
import { createFlowEngine } from "../src/engine/create-flow-engine";
import { compile } from "../src/flow";
import { makeSyntheticForm } from "./synthetic";

// pnpm engine-report — what a consumer's users download, and startup time.
// Bundled the way a consumer's bundler would: tree-shaken, minified, with
// zod included (every consumer pays for it). Needs both packages built.

import * as esbuild from "esbuild";
const packagesDir = fileURLToPath(new URL("../..", import.meta.url));

async function bundled(source: string): Promise<{ min: number; gz: number; zod: boolean }> {
  const out = await esbuild.build({
    stdin: { contents: source, resolveDir: packagesDir, loader: "ts" },
    bundle: true,
    minify: true,
    format: "esm",
    platform: "browser",
    write: false,
    logLevel: "silent",
  });
  const code = out.outputFiles[0].text;
  return { min: code.length, gz: gzipSync(code).length, zod: /ZodError|ZodType/.test(code) };
}

const CASES = [
  ["core createEngine (today)", `export { createEngine } from "./core/dist/index.mjs";`],
  ["fieldcraft createEngine", `export { createEngine } from "./fieldcraft/dist/index.mjs";`],
  [
    "fieldcraft createFlowEngine",
    `export { createFlowEngine } from "./fieldcraft/dist/index.mjs";`,
  ],
  [
    "fieldcraft/lean createFlowEngine",
    `export { createFlowEngine } from "./fieldcraft/dist/lean.mjs";`,
  ],
] as const;

const kb = (bytes: number) => `${(bytes / 1024).toFixed(1)} KB`;

function median(runs: number, fn: () => void): number {
  const times: number[] = [];
  for (let i = 0; i < runs; i++) {
    const start = performance.now();
    fn();
    times.push(performance.now() - start);
  }
  return times.sort((a, b) => a - b)[Math.floor(runs / 2)];
}

it("prints the engine report", async () => {
  const lines = ["| Import | Minified | Gzipped | Includes zod |", "|---|---|---|---|"];
  for (const [label, source] of CASES) {
    const b = await bundled(source);
    const cells = [label, kb(b.min), kb(b.gz), b.zod ? "yes" : "no"];
    lines.push(`| ${cells.join(" | ")} |`);
  }

  const form = makeSyntheticForm(1000);
  const { flow, content } = compile(form);
  const options = { telemetry: false };
  const timed = [
    ["createEngine(schema)", () => createEngine(form, options)],
    ["createFlowEngine({ flow, content })", () => createFlowEngine({ flow, content }, options)],
    ["createFlowEngine({ flow })", () => createFlowEngine({ flow }, options)],
    ["compile(schema) — authoring time", () => compile(form)],
  ] as const;
  lines.push("", "| Startup, 1,000 questions (median of 25) | ms |", "|---|---|");
  for (const [label, fn] of timed) {
    fn();
    lines.push(`| ${label} | ${median(25, fn).toFixed(1)} |`);
  }
  console.log(`\n${lines.join("\n")}\n`);
}, 120_000);
