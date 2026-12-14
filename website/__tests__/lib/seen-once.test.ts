import { describe, it, expect } from "vitest";
import { createSeenOnce } from "../../lib/seen-once";

describe("createSeenOnce", () => {
  it("accepts a key once within the window, and again after it", () => {
    const seen = createSeenOnce({ windowMs: 1000, max: 10 });
    expect(seen.first("a", 0)).toBe(true);
    expect(seen.first("a", 500)).toBe(false);
    expect(seen.first("a", 1500)).toBe(true);
  });

  it("stays bounded: past max, the oldest key is forgotten", () => {
    const seen = createSeenOnce({ windowMs: 60_000, max: 2 });
    seen.first("a", 0);
    seen.first("b", 1);
    seen.first("c", 2);
    expect(seen.first("a", 3)).toBe(true);
    expect(seen.first("c", 4)).toBe(false);
  });
});
