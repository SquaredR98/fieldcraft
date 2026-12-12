import { useEffect, type RefObject } from "react";

const TYPING = "input, textarea, select, [contenteditable='true']";

/** A, B, C… pick the matching `[data-slot="choice-key"]` option inside `container`. */
export function useLetterKeys(container: RefObject<HTMLElement | null>, enabled: boolean): void {
  useEffect(() => {
    if (!enabled) {
      return;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) {
        return;
      }
      if (!/^[a-z]$/i.test(event.key)) {
        return;
      }
      const target = event.target as Element | null;
      if (target?.closest?.(TYPING)) {
        return;
      }
      const keys = container.current?.querySelectorAll("[data-slot='choice-key']");
      const key = keys?.[event.key.toLowerCase().charCodeAt(0) - 97];
      const label = key?.closest("label");
      if (!label) {
        return;
      }
      event.preventDefault();
      (label.control ?? label).click();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [container, enabled]);
}

