import { createContext, useContext } from "react";
import { layouts, type Layout } from "./layout";

const LayoutContext = createContext<Layout>(layouts.card);

/** Provides the form's resolved layout to the fields inside it. */
export const LayoutProvider = LayoutContext.Provider;

/** The layout the form is drawn with, for fields whose look follows it. */
export function useLayout(): Layout {
  return useContext(LayoutContext);
}
