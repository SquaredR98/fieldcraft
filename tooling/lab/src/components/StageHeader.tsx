import type { Scenario } from "@squaredr/fieldcraft-scenarios";

export function StageHeader({ scenario }: { scenario: Scenario }) {
  return (
    <header className="fc-lab-stage__header">
      <h1 className="fc-lab-stage__title">{scenario.title}</h1>
      {scenario.description && <p className="fc-lab-stage__description">{scenario.description}</p>}
    </header>
  );
}
