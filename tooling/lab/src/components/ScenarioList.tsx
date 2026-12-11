import { useId } from "react";
import type { Scenario } from "@squaredr/fieldcraft-scenarios";

type Props = {
  scenarios: Scenario[];
  activeId: string;
  onSelect: (id: string) => void;
  /** Whether each scenario passes when run headless, by id. */
  passed: Map<string, boolean>;
};

const SEPARATOR = " · ";

type Group = { name: string; scenarios: Scenario[] };

/** "Jumps · no rules" goes under Jumps; a title without a prefix goes under General. */
function groupsOf(scenarios: Scenario[]): Group[] {
  const groups = new Map<string, Scenario[]>();
  for (const s of scenarios) {
    const name = s.title.includes(SEPARATOR) ? s.title.split(SEPARATOR)[0] : "General";
    groups.set(name, [...(groups.get(name) ?? []), s]);
  }
  return [...groups].map(([name, list]) => ({ name, scenarios: list }));
}

const shortTitle = (title: string) =>
  title.includes(SEPARATOR) ? title.slice(title.indexOf(SEPARATOR) + SEPARATOR.length) : title;

export function ScenarioList({ scenarios, activeId, onSelect, passed }: Props) {
  const failingId = useId();
  return (
    <nav className="fc-lab-list" aria-label="Scenarios">
      {groupsOf(scenarios).map((group) => (
        <section key={group.name} className="fc-lab-list__group">
          <h2 className="fc-lab-list__heading">{group.name}</h2>
          <ul>
            {group.scenarios.map((s) => {
              const label = shortTitle(s.title);
              const failed = passed.get(s.id) === false;
              return (
                <li key={s.id}>
                  <button
                    type="button"
                    className="fc-lab-list__item"
                    aria-current={s.id === activeId ? "true" : undefined}
                    aria-label={label === s.title ? undefined : s.title}
                    aria-describedby={failed ? failingId : undefined}
                    data-status={failed ? "failed" : "passed"}
                    onClick={() => onSelect(s.id)}
                  >
                    {label}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      <span id={failingId} hidden>
        Failing
      </span>
    </nav>
  );
}
