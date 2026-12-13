import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { transformSync } from "esbuild";
import { validateSchema } from "../src/index";

// Every complete schema in the docs-v2 examples passes the schema check:
// `{ … } satisfies FormEngineSchema` literals in TS/TSX blocks, and JSON
// blocks with "sections". Acceptance agents copy these first; a broken one
// is the first thing a new developer meets.

const docs = resolve(__dirname, "../../../website/content/docs-v2");

function pages(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) {
      return pages(path);
    }
    return path.endsWith(".md") ? [path] : [];
  });
}

/** The object literal that ends at `end` (just before " satisfies"), by brace matching. */
function literalBefore(code: string, end: number): string | null {
  let depth = 0;
  for (let i = end - 1; i >= 0; i--) {
    if (code[i] === "}") {
      depth++;
    } else if (code[i] === "{" && --depth === 0) {
      return code.slice(i, end);
    }
  }
  return null;
}

/** Shortened examples elide with a comment or "..."; only complete ones are checked. */
function isComplete(literal: string | null): literal is string {
  return !!literal && literal.includes("sections:") && !/\/\*|\.\.\./.test(literal);
}

function evaluate(literal: string): unknown {
  const js = transformSync(`module.exports = (${literal});`, { loader: "ts" }).code;
  const mod = { exports: {} as unknown };
  new Function("module", js)(mod);
  return mod.exports;
}

type Example = { where: string; schema: unknown };

function fromBlock(where: string, lang: string, code: string): Example[] {
  if (lang === "json") {
    const isSchema = code.includes('"sections"') && code.includes('"submitAction"');
    return isSchema ? [{ where: `${where} (json)`, schema: JSON.parse(code) }] : [];
  }
  return [...code.matchAll(/\s+satisfies FormEngineSchema\b/g)]
    .map((m) => literalBefore(code, m.index!))
    .filter(isComplete)
    .map((literal) => ({ where, schema: evaluate(literal) }));
}

function examples(): Example[] {
  const pro = join("docs-v2", "pro");
  return pages(docs)
    .filter((page) => !page.includes(pro))
    .flatMap((page) => {
      const text = readFileSync(page, "utf8").replace(/\r\n/g, "\n");
      const where = page.slice(docs.length + 1);
      return [...text.matchAll(/```(\w+)[^\n]*\n([\s\S]*?)```/g)].flatMap(([, lang, code]) =>
        fromBlock(where, lang, code),
      );
    });
}

const all = examples();

describe("docs-v2 example schemas", () => {
  it("finds the examples", () => {
    expect(all.length).toBeGreaterThan(5);
  });

  it.each(all.map((e, i) => [`${e.where} #${i}`, e.schema] as const))(
    "%s passes the schema check",
    (_, schema) => {
      expect(() => validateSchema(schema)).not.toThrow();
    },
  );
});
