import type { FormState } from "@squaredr/fieldcraft";

const answered = (v: unknown) =>
  v !== undefined && v !== null && v !== "" && !(Array.isArray(v) && v.length === 0);

export function heldValues(state: FormState): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(state.values).filter(([id, v]) => answered(v) && !(id in state.activeValues)),
  );
}
