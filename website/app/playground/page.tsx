import { PlaygroundView } from "@/components/playground/PlaygroundView";
import { getPlaygroundScenarios } from "@/lib/playground/scenarios";

type Search = { scenario?: string; view?: string; layout?: string; case?: string };
type Props = { searchParams: Promise<Search> };

const VIEWS = ["studio", "present", "layouts"] as const;

export default async function PlaygroundPage({ searchParams }: Props) {
  const { scenario, view, layout, case: useCase } = await searchParams;
  return (
    <PlaygroundView
      scenarios={getPlaygroundScenarios()}
      initial={{ scenario, view: VIEWS.find((v) => v === view), layout, useCase }}
    />
  );
}
