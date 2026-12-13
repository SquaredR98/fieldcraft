import { SkeletonCheckView } from "@/components/playground/SkeletonCheckView";

type Props = { searchParams: Promise<{ layout?: string }> };

export default async function SkeletonCheckPage({ searchParams }: Props) {
  const { layout } = await searchParams;
  return <SkeletonCheckView layout={layout === "spread" ? "spread" : "card"} />;
}
