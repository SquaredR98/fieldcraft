import { StudioView } from "@/components/playground/StudioView";
import { getPlaygroundScenarios } from "@/lib/playground/scenarios";

export default function StudioPage() {
  return <StudioView scenarios={getPlaygroundScenarios()} />;
}
