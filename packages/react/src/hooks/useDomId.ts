import { createContext, useCallback, useContext } from "react";
import type { Question } from "@squaredr/fieldcraft";

/** Each form's id prefix, so two forms on one page never share a DOM id. */
export const DomIdContext = createContext("");

/** Turns a question or section id into this form's DOM id for it. */
export function useDomId(): (id: string) => string {
  const prefix = useContext(DomIdContext);
  return useCallback((id: string) => prefix + id, [prefix]);
}

/** The DOM id of a field as the renderer drew it; its question id outside a form. */
export function fieldDomId(field: Question): string {
  return (field as Question & { domId?: string }).domId ?? field.id;
}
