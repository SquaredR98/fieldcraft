import { LAYOUTS, type LayoutEntry, type UseCase } from "@/lib/playground/layout-catalog";

export type LayoutPick = { layout: LayoutEntry; useCase: UseCase };

export function pickLayout(layoutId?: string | null, caseId?: string | null): LayoutPick {
  const layout = LAYOUTS.find((l) => l.id === layoutId) ?? LAYOUTS[0];
  const useCase = layout.useCases.find((u) => u.id === caseId) ?? layout.useCases[0];
  return { layout, useCase };
}
