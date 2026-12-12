import { LAYOUTS } from "@/lib/playground/layout-catalog";
import "./styles.css";

type Props = { activeId: string; onSelect: (id: string) => void };

export function LayoutList({ activeId, onSelect }: Props) {
  return (
    <nav className="fc-pg-layouts" aria-label="Layouts">
      {LAYOUTS.map((l) => {
        const active = l.id === activeId;
        return (
          <button
            key={l.id}
            type="button"
            className="fc-pg-layouts__item"
            aria-current={active ? "true" : undefined}
            onClick={() => onSelect(l.id)}
          >
            <span className="fc-pg-layouts__row">
              <span className="fc-pg-layouts__name">{l.name}</span>
              <span className="fc-pg-layouts__pill" data-status={l.status}>
                {l.status === "built" ? "Built" : l.milestone}
              </span>
            </span>
            {active && <span className="fc-pg-layouts__summary">{l.summary}</span>}
          </button>
        );
      })}
    </nav>
  );
}
