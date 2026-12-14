"use client";

import { useEffect } from "react";
import { OPEN_DOCS_SEARCH } from "@/utils/docs/open-search";

const typing = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));

/** Calls `open` on Cmd/Ctrl+K, on "/" (unless typing in a field), and on openDocsSearch(). */
export function useSearchShortcut(open: () => void): void {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        open();
      } else if (e.key === "/" && !e.metaKey && !e.ctrlKey && !e.altKey && !typing(e.target)) {
        e.preventDefault();
        open();
      }
    };
    document.addEventListener("keydown", onKey);
    window.addEventListener(OPEN_DOCS_SEARCH, open);
    return () => {
      document.removeEventListener("keydown", onKey);
      window.removeEventListener(OPEN_DOCS_SEARCH, open);
    };
  }, [open]);
}
