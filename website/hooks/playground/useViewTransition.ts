"use client";

import { useCallback } from "react";
import { flushSync } from "react-dom";

export function useViewTransition() {
  return useCallback((change: () => void) => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!document.startViewTransition || reduced) {
      change();
      return;
    }
    document.startViewTransition(() => flushSync(change));
  }, []);
}
