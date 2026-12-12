import { useEffect, type RefObject } from "react";
import { choiceIndex, type ChoiceKeys } from "../utils/choice-keys";

const TYPING = "input, textarea, select, [contenteditable='true']";
const KEY = "[data-slot='choice-key']";

/**
 * The layout's choice keys (A, B, C…; 1, 2, 3…; or your own) pick the
 * matching option of a keyed choice question inside `container`: the one
 * that has focus, else the only one on screen. With several and none
 * focused, a key does nothing.
 */
export function useChoiceKeys(container: RefObject<HTMLElement | null>, keys: ChoiceKeys): void {
  useEffect(() => {
    if (keys === "none") {
      return;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) {
        return;
      }
      const index = choiceIndex(keys, event.key);
      if (index < 0) {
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
      const key = field?.querySelectorAll(KEY)[index];
      const label = key?.closest("label");
      if (!label) {
        return;
      }
      event.preventDefault();
      (label.control ?? label).click();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [container, keys]);
}
