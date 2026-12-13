import { describe, it, expect } from "vitest";
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";

// The docs' table of every message key (acceptance agent T4: a translator
// had no list of keys or placeholders) is generated from the source; this
// fails when a key is added, changed or removed without regenerating it.
describe("docs-v2/react/messages.md", () => {
  it("lists every message key, with its English and placeholders", () => {
    const script = resolve(process.cwd(), "scripts/messages-table.mjs");
    expect(() => execFileSync(process.execPath, [script, "--check"], { stdio: "pipe" })).not.toThrow();
  });
});
