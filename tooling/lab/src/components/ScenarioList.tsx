import type { Scenario } from "@squaredr/fieldcraft-scenarios";

type Props = {
  scenarios: Scenario[];
  activeId: string;
  onSelect: (id: string) => void;
};

export function ScenarioList({ scenarios, activeId, onSelect }: Props) {
  return (
    <nav className="fc-lab-list" aria-label="Scenarios">
      <ul>
        {scenarios.map((s) => (
          <li key={s.id}>
            <button
              type="button"
              className="fc-lab-list__item"
              aria-current={s.id === activeId ? "true" : undefined}
              onClick={() => onSelect(s.id)}
            >
              {s.title}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}
