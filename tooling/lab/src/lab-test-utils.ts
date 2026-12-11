import { fireEvent, screen } from "@testing-library/react";
import type { EngineMode } from "./usePlayer";

// What a person does to reach the detail the Lab keeps out of the way.

export type DetailsTabName = "Checks" | "State" | "Network" | "Sizes";

/** Open a tab of the Details drawer (left open if it already is). */
export function openDetails(name: DetailsTabName): void {
  const tab = screen.getByRole("tab", { name });
  if (tab.getAttribute("aria-selected") !== "true") {
    fireEvent.click(tab);
  }
}

/** Choose what runs the form, in the player bar. */
export function pickEngine(mode: EngineMode): void {
  fireEvent.change(screen.getByLabelText("Engine"), { target: { value: mode } });
}
