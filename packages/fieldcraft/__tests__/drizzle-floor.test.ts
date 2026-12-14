import { readFileSync } from "node:fs";
import { describe, it, expect } from "vitest";

// drizzle-orm before 0.45.2 escapes SQL identifiers improperly, so a table
// name can carry SQL (GHSA-gpj5-g38j-94v9). The peer range must exclude them.

const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")) as {
  peerDependencies: Record<string, string>;
};

describe("drizzle-orm peer range", () => {
  it("starts at 0.45.2", () => {
    const floor = /^>=\s*(\d+)\.(\d+)\.(\d+)/.exec(pkg.peerDependencies["drizzle-orm"] ?? "");
    expect(floor, pkg.peerDependencies["drizzle-orm"]).not.toBeNull();
    const [major, minor, patch] = floor!.slice(1).map(Number) as [number, number, number];
    expect(major * 1e6 + minor * 1e3 + patch).toBeGreaterThanOrEqual(45 * 1e3 + 2);
  });
});
