"use client";

import { useEffect } from "react";

export function useUrlSync(params: Record<string, string>) {
  const query = new URLSearchParams(params).toString();
  useEffect(() => {
    window.history.replaceState(window.history.state, "", `?${query}`);
  }, [query]);
}
