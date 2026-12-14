/**
 * A per-key request counter over a fixed window, held in memory. A key (an
 * IP address) is kept only for its window: expired keys are swept on each
 * call, so none outlives its window by more than the time to the next
 * request. The privacy policy (section 3.6) relies on this.
 */
export function createRateLimiter(options: { max: number; windowMs: number }) {
  const windows = new Map<string, { count: number; resetAt: number }>();

  function sweep(now: number): void {
    for (const [key, entry] of windows) {
      if (now >= entry.resetAt) windows.delete(key);
    }
  }

  return {
    /** Counts a request for `key`; true when it is over the limit. */
    limited(key: string, now: number = Date.now()): boolean {
      sweep(now);
      const entry = windows.get(key);
      if (!entry) {
        windows.set(key, { count: 1, resetAt: now + options.windowMs });
        return false;
      }
      entry.count += 1;
      return entry.count > options.max;
    },
    has: (key: string) => windows.has(key),
    size: () => windows.size,
  };
}
