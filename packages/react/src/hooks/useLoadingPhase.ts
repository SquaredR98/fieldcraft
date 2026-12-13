import { useEffect, useState } from "react";

type Phase = "idle" | "waiting" | "shown" | "holding";

/**
 * Times the skeleton around a load. `waiting`: loading, skeleton not yet
 * visible (inside `delayMs`). `shown`: visible. `holding`: the load is done
 * but the skeleton has been visible for less than `minMs`, so it stays, and
 * never blinks on and straight off.
 */
export function useLoadingPhase(
  active: boolean,
  delayMs: number,
  minMs: number,
): { loading: boolean; shown: boolean } {
  const [phase, setPhase] = useState<{ name: Phase; shownAt: number }>({
    name: active ? "waiting" : "idle",
    shownAt: 0,
  });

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
      const timer = setTimeout(() => setPhase({ name: "shown", shownAt: Date.now() }), delayMs);
      return () => clearTimeout(timer);
    }
    if (phase.name === "holding") {
      const left = Math.max(0, minMs - (Date.now() - phase.shownAt));
      const timer = setTimeout(() => setPhase({ name: "idle", shownAt: 0 }), left);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [phase, delayMs, minMs]);

  return {
    loading: active || phase.name === "holding",
    shown: phase.name === "shown" || phase.name === "holding",
  };
}
