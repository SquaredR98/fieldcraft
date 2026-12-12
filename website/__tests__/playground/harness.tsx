import { vi } from "vitest";
import { render } from "@testing-library/react";
import type { Scenario } from "@squaredr/fieldcraft-scenarios";
import { FlowProvider } from "@/components/playground/FlowProvider";
import { LayoutsView } from "@/components/playground/LayoutsView";
import { PlaygroundShell } from "@/components/playground/PlaygroundShell";
import { PresentView } from "@/components/playground/PresentView";
import { StudioView } from "@/components/playground/StudioView";

// What the routes build, without a Next router: shell → engine → view.
export const route = { path: "/playground" };

vi.mock("next/navigation", () => ({
  usePathname: () => route.path,
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

function Scenario({ scenario, view }: { scenario: Scenario; view: "studio" | "present" }) {
  return (
    <PlaygroundShell>
      <FlowProvider scenario={scenario}>
        {view === "studio" ? <StudioView scenarios={[scenario]} /> : <PresentView />}
      </FlowProvider>
    </PlaygroundShell>
  );
}

/** Studio for one scenario; `go` moves between Studio and Present as the routes do, keeping the engine. */
export function openScenario(scenario: Scenario) {
  route.path = `/playground/${scenario.id}`;
  const result = render(<Scenario scenario={scenario} view="studio" />);
  const go = (view: "studio" | "present") => {
    route.path = view === "present" ? `/playground/${scenario.id}/present` : `/playground/${scenario.id}`;
    result.rerender(<Scenario scenario={scenario} view={view} />);
  };
  return { ...result, go };
}

export function openLayout(layoutId: string, caseId: string) {
  route.path = `/playground/layouts/${layoutId}/${caseId}`;
  return render(
    <PlaygroundShell>
      <LayoutsView layoutId={layoutId} caseId={caseId} />
    </PlaygroundShell>,
  );
}
