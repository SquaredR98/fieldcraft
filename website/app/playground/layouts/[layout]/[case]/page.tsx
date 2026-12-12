import { notFound } from "next/navigation";
import { LayoutsView } from "@/components/playground/LayoutsView";
import { LAYOUTS } from "@/lib/playground/layout-catalog";

type Props = { params: Promise<{ layout: string; case: string }> };

export default async function LayoutCasePage({ params }: Props) {
  const { layout: layoutId, case: caseId } = await params;
  const layout = LAYOUTS.find((l) => l.id === decodeURIComponent(layoutId));
  const useCase = layout?.useCases.find((u) => u.id === decodeURIComponent(caseId));
  if (!layout || !useCase) notFound();
  return <LayoutsView layoutId={layout.id} caseId={useCase.id} />;
}
