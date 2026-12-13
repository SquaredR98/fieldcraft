import { useEffect, useState } from "react";

type Phase = "idle" | "waiting" | "shown" | "holding";

/**
 * Times the skeleton around a load. `waiting`: loading, skeleton not yet
 * visible (inside `delayMs`). `shown`: visible. `holding`: the load is done
 * but the skeleton has been visible for less than `minMs`, so it stays, and
 * never blinks on and straight off.
 */
export function useLoadingPhase<R>(
  active: boolean,
  reason: R | null,
  delayMs: number,
  minMs: number,
): { loading: boolean; shown: boolean; reason: R | null } {
  const [phase, setPhase] = useState<{ name: Phase; shownAt: number }>({
    name: active ? "waiting" : "idle",
    shownAt: 0,
  });
  // The reason of the load being shown, kept through the hold.
  const [lastReason, setLastReason] = useState<R | null>(reason);
  if (active && reason !== null && reason !== lastReason) {
    setLastReason(reason);
  }

  // State derived from `active`, set during render (no extra effect pass).
  if (active && (phase.name === "idle" || phase.name === "holding")) {
    setPhase({ name: phase.name === "holding" ? "shown" : "waiting", shownAt: phase.shownAt });
  } else if (!active && phase.name === "waiting") {
    setPhase({ name: "idle", shownAt: 0 });
  } else if (!active && phase.name === "shown") {
    setPhase({ name: "holding", shownAt: phase.shownAt });
  }

  useEffect(() => {
    if (phase.name === "waiting") {
      // Only if still waiting: a timer that fires after the load ended (before
      // this effect's cleanup ran) must not bring the skeleton back.
      const timer = setTimeout(
        () => setPhase((p) => (p.name === "waiting" ? { name: "shown", shownAt: Date.now() } : p)),
        delayMs,
      );
      return () => clearTimeout(timer);
    }
    if (phase.name === "holding") {
      const left = Math.max(0, minMs - (Date.now() - phase.shownAt));
      const timer = setTimeout(
        () => setPhase((p) => (p.name === "holding" ? { name: "idle", shownAt: 0 } : p)),
        left,
      );
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [phase, delayMs, minMs]);

  const loading = active || phase.name === "holding";
  return {
    loading,
    shown: phase.name === "shown" || phase.name === "holding",
    reason: active ? reason : loading ? lastReason : null,
  };
}
