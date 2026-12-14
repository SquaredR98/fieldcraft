import { notFound, redirect } from "next/navigation";
import { LAYOUTS } from "@/lib/playground/layout-catalog";
import { layoutHref } from "@/utils/playground/route";

type Props = { params: Promise<{ layout: string }> };

export default async function LayoutIndex({ params }: Props) {
  const { layout: id } = await params;
  const layout = LAYOUTS.find((l) => l.id === decodeURIComponent(id));
  if (!layout) notFound();
  redirect(layoutHref(layout.id, layout.useCases[0].id));
}
