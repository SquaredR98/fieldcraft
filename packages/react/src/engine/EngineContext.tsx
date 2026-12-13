import { createContext, useContext } from "react";
import type { FormEngine } from "@squaredr/fieldcraft";

/** The engine of the nearest form, for hooks inside it (useField(id)). */
export const EngineContext = createContext<FormEngine | null>(null);

/** The nearest form's engine, or null outside one. */
export function useFormEngineInContext(): FormEngine | null {
  return useContext(EngineContext);
}
