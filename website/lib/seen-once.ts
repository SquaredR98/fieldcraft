/**
 * Remembers keys for a window, to accept each one once: a replayed request
 * inside its timestamp window is recognised. Bounded: past `max` keys, the
 * oldest are dropped. In memory, per server instance.
 */
export function createSeenOnce(options: { windowMs: number; max: number }) {
  const seen = new Map<string, number>();

  return {
    /** True the first time `key` is seen within the window; false after. */
    first(key: string, now: number = Date.now()): boolean {
      for (const [k, at] of seen) {
        if (now - at < options.windowMs) break;
        seen.delete(k);
      }
      if (seen.has(key)) return false;
      seen.set(key, now);
      if (seen.size > options.max) seen.delete(seen.keys().next().value!);
      return true;
    },
  };
}
