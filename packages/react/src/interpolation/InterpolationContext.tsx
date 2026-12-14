import { createContext, useContext, type ReactNode } from "react";
import type { InterpolateOptions } from "@squaredr/fieldcraft";

/** Fills in `{{field}}` from the nearest form's visible answers. */
export type Fill = (text: string, options?: InterpolateOptions) => string;

const unchanged: Fill = (text) => text;
const InterpolationContext = createContext<Fill>(unchanged);

export function InterpolationProvider({ fill, children }: { fill: Fill; children: ReactNode }) {
  return <InterpolationContext.Provider value={fill}>{children}</InterpolationContext.Provider>;
}

/** `fill(text, { escape })`: `{{field}}` filled in from the form's answers; text as is outside a form. */
export function useInterpolate(): Fill {
  return useContext(InterpolationContext);
}
