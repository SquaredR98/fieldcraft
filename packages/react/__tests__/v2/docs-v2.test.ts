import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import * as engine from "@squaredr/fieldcraft";
import * as react from "../../src";
import * as fields from "../../src/fields";
import * as messages from "../../src/messages";

// The 2.0 docs (website/content/docs-v2) are written while 2.0 is built.
// Every name they import from the package must exist, so a renamed or removed
// export fails here instead of in a reader's editor.

const DOCS = resolve(process.cwd(), "../../website/content/docs-v2");

const pages = readdirSync(DOCS, { recursive: true, encoding: "utf8" })
  .filter((file) => file.endsWith(".md") && file !== "STATUS.md")
  .map((file) => ({ file, text: readFileSync(join(DOCS, file), "utf8") }));

const ENTRIES: Record<string, Record<string, unknown>> = {
  "@squaredr/fieldcraft": engine,
  "@squaredr/fieldcraft/react": react,
  "@squaredr/fieldcraft/react/fields": fields,
  "@squaredr/fieldcraft/react/messages": messages,
};

/** Value imports only: `import type { … }` names are types and have no runtime value. */
function importsOf(text: string) {
  const found: { entry: string; name: string }[] = [];
  for (const m of text.matchAll(/import\s+(type\s+)?\{([^}]+)\}\s+from\s+['"]([^'"]+)['"]/g)) {
    const [, isType, names, entry] = m;
    if (isType || !(entry in ENTRIES)) continue;
    for (const raw of names.split(",")) {
      const name = raw.trim().replace(/^type\s+/, "").split(/\s+as\s+/)[0];
      if (name && !raw.trim().startsWith("type ")) found.push({ entry, name });
    }
  }
  return found;
}

describe("docs-v2", () => {
  it("finds the pages", () => {
    expect(pages.length).toBeGreaterThan(20);
  });

  it.each(pages.map((p) => [p.file, p.text] as const))(
    "%s imports only names the package exports",
    (_, text) => {
      const missing = importsOf(text).filter(({ entry, name }) => !(name in ENTRIES[entry]));
      expect(missing).toEqual([]);
    },
  );
});
