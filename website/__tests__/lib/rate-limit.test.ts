import { describe, it, expect } from "vitest";
import { createRateLimiter } from "../../lib/rate-limit";

// The privacy policy says the telemetry endpoint keeps an IP address in
// memory only for its one-minute rate-limit window. Found 2026-12-14: the
// map kept every IP for the life of the process.

describe("createRateLimiter", () => {
  it("allows the limit within a window, then refuses", () => {
    const limiter = createRateLimiter({ max: 3, windowMs: 60_000 });
    const results = [1, 2, 3, 4].map(() => limiter.limited("1.2.3.4", 1000));
    expect(results).toEqual([false, false, false, true]);
  });

  it("starts a new window once the old one has passed", () => {
    const limiter = createRateLimiter({ max: 1, windowMs: 60_000 });
    limiter.limited("1.2.3.4", 0);
    expect(limiter.limited("1.2.3.4", 30_000)).toBe(true);
    expect(limiter.limited("1.2.3.4", 61_000)).toBe(false);
  });

  it("keeps no IP address past its window", () => {
    const limiter = createRateLimiter({ max: 100, windowMs: 60_000 });
    limiter.limited("1.1.1.1", 0);
    limiter.limited("2.2.2.2", 10_000);
    expect(limiter.size()).toBe(2);
    limiter.limited("3.3.3.3", 65_000);
    // 1.1.1.1's window ended at 60s: gone. 2.2.2.2's runs to 70s: kept.
    expect(limiter.has("1.1.1.1")).toBe(false);
    expect(limiter.has("2.2.2.2")).toBe(true);
    limiter.limited("4.4.4.4", 130_000);
    expect(limiter.size()).toBe(1);
  });
});
