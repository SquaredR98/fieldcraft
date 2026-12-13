import type { KeyboardEvent } from "react";

// The ARIA radio group pattern, for fields that draw their own role="radio"
// buttons: arrows move and choose (wrapping), Home / End jump to the ends.

/** On the role="radiogroup" element. Choosing clicks the option, so its own handler runs. */
export function onRadioGroupKeyDown(e: KeyboardEvent<HTMLElement>): void {
  const radios = [...e.currentTarget.querySelectorAll<HTMLElement>('[role="radio"]:not([disabled])')];
  const from = radios.indexOf((e.target as HTMLElement).closest<HTMLElement>('[role="radio"]')!);
  if (from < 0 || radios.length === 0) return;
  const last = radios.length - 1;
  const to =
    e.key === "ArrowRight" || e.key === "ArrowDown"
      ? (from + 1) % radios.length
      : e.key === "ArrowLeft" || e.key === "ArrowUp"
        ? (from - 1 + radios.length) % radios.length
        : e.key === "Home"
          ? 0
          : e.key === "End"
            ? last
            : -1;
  if (to < 0) return;
  e.preventDefault();
  radios[to].focus();
  radios[to].click();
}

/** One Tab stop per group: the chosen option, else the first. */
export function radioTabIndex(selected: boolean, index: number, anySelected: boolean): 0 | -1 {
  return selected || (!anySelected && index === 0) ? 0 : -1;
}
