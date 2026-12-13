import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, resolve } from "node:path";

// Every name a docs-v2 page imports from @squaredr/fieldcraft/react (values
// and types) is exported by it. Found by acceptance agent T1 (2026-12-13):
// the first example in getting-started imported a type /react did not export.

const docs = resolve(process.cwd(), "../../website/content/docs-v2");
const index = readFileSync(resolve(process.cwd(), "src/index.ts"), "utf8");

function pages(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? pages(path) : path.endsWith(".md") ? [path] : [];
  });
}

const imports = pages(docs).flatMap((page) =>
  [...readFileSync(page, "utf8").matchAll(/import (?:type )?\{([^}]+)\} from ['"]@squaredr\/fieldcraft\/react['"]/g)].flatMap(
    (m) =>
      m[1]
        .split(",")
        .map((n) => n.replace(/^\s*type\s+/, "").trim())
        .filter(Boolean)
        .map((name) => ({ page: page.slice(docs.length + 1), name })),
  ),
);

describe("docs-v2 imports from /react", () => {
  it("finds imports to check", () => {
    expect(imports.length).toBeGreaterThan(10);
  });

  it.each(imports.map((i) => [`${i.page}: ${i.name}`, i.name] as const))("%s is exported", (_, name) => {
    expect(index).toMatch(new RegExp(String.raw`\b${name}\b`));
  });
});
