import { useEffect, type RefObject } from "react";

const TYPING = "input, textarea, select, [contenteditable='true']";
const KEY = "[data-slot='choice-key']";

/**
 * A, B, C… pick the matching option of a lettered choice question inside
 * `container`: the one that has focus, else the only one on screen. With
 * several and none focused, a letter does nothing.
 */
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
      if (target?.closest?.(TYPING) || !container.current) {
        return;
      }
      const lettered = [...container.current.querySelectorAll("[data-slot='field']")].filter((field) =>
        field.querySelector(KEY),
      );
      const focused = lettered.find((field) => field.contains(document.activeElement));
      const field = focused ?? (lettered.length === 1 ? lettered[0] : undefined);
      const key = field?.querySelectorAll(KEY)[event.key.toLowerCase().charCodeAt(0) - 97];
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
