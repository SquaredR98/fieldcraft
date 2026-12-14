import { describe, it, expect } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

// @squaredr/fieldcraft/lean must never reach zod: a bundler can only drop zod
// if nothing the lean entry imports ever imports it. Walk the real import
// graph from src/lean.ts, so a future import that reconnects it fails here.

const src = resolve(dirname(fileURLToPath(import.meta.url)), "../src");

function resolveImport(from: string, spec: string): string | null {
  if (!spec.startsWith(".")) {
    return null;
  }
  const base = resolve(dirname(from), spec);
  return [`${base}.ts`, `${base}/index.ts`].find(existsSync) ?? null;
}

/** Runtime imports only: `import type` and `export type` are erased. */
function runtimeImports(file: string): string[] {
  const code = readFileSync(file, "utf8");
  const pattern = /^\s*(?:import|export)\s+(?!type\b)[^;]*?from\s+["']([^"']+)["']/gm;
  return [...code.matchAll(pattern)].map((m) => m[1]);
}

// zod itself or any subpath of it (the engine imports zod/mini).
const isZod = (spec: string) => spec === "zod" || spec.startsWith("zod/");

function reachable(entry: string): { files: Set<string>; packages: Set<string> } {
  const files = new Set<string>();
  const packages = new Set<string>();
  const queue = [entry];
  while (queue.length > 0) {
    const file = queue.pop() as string;
    if (files.has(file)) {
      continue;
    }
    files.add(file);
    for (const spec of runtimeImports(file)) {
      const target = resolveImport(file, spec);
      if (target) {
        queue.push(target);
      } else if (!spec.startsWith(".")) {
        packages.add(spec);
      }
    }
  }
  return { files, packages };
}

describe("the /lean entry", () => {
  const { files, packages } = reachable(resolve(src, "lean.ts"));
  const relative = [...files].map((f) => f.slice(src.length + 1).replace(/\\/g, "/"));

  it("never imports zod", () => {
    expect([...packages].filter(isZod)).toEqual([]);
  });

  it("never reaches the authoring-schema validator or the compiler", () => {
    expect(relative).not.toContain("schema/schema-validator.ts");
    expect(relative).not.toContain("flow/compile.ts");
  });

  it("does reach the engine, so it can actually run a form", () => {
    expect(relative).toContain("engine/build-engine.ts");
    expect(relative).toContain("engine/create-flow-engine.ts");
  });

  it("is checked against a graph the walker really sees (sanity)", () => {
    const main = reachable(resolve(src, "index.ts"));
    expect([...main.packages].some(isZod)).toBe(true);
  });
});

// Every subpath gets a boundary test like the ones above (flow-map spec §11.4).
// These land with the subpath they guard.
describe("the engine entries never reach the React side", () => {
  // /react is the only client entry; the engine must load on a server and in
  // apps without React. dist is checked too, by scripts/check-dist.mjs.
  const reactSide = ["react", "react-dom", "radix-ui", "dompurify"];

  it.each(["index.ts", "lean.ts"])("src/%s", (entry) => {
    const { packages } = reachable(resolve(src, entry));
    const reached = [...packages].filter((p) =>
      reactSide.some((name) => p === name || p.startsWith(`${name}/`)),
    );

    expect(reached).toEqual([]);
  });
});

describe("subpath boundaries still to come", () => {
  it.todo("engine entries never reach src/data (with the data move to /data)");
});
