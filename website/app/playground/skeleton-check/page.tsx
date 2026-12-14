import { notFound } from "next/navigation";
import { docsPreviewEnabled } from "@/lib/docs-preview";
import { SkeletonCheckView } from "@/components/playground/SkeletonCheckView";

type Props = { searchParams: Promise<{ layout?: string }> };

export default async function SkeletonCheckPage({ searchParams }: Props) {
  // A development check, never public.
  if (!docsPreviewEnabled) notFound();
  const { layout } = await searchParams;
  return <SkeletonCheckView layout={layout === "spread" ? "spread" : "card"} />;
}
