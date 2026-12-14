import {
  ChevronRight,
  FileText,
  Footprints,
  Link2,
  ListOrdered,
  MessagesSquare,
  Save,
  Shuffle,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import type { Scenario } from "@squaredr/fieldcraft-scenarios";
import { scenarioHref } from "@/utils/playground/route";
import { groupScenarios } from "@/utils/playground/scenario-groups";
import "./styles.css";

type Props = { scenarios: Scenario[]; activeId: string };

const GROUP_ICONS: Record<string, LucideIcon> = {
  Showcase: Sparkles,
  General: MessagesSquare,
  Jumps: Shuffle,
  Footprint: Footprints,
  Stepped: ListOrdered,
  "Deep link": Link2,
  Drafts: Save,
};

export function ScenarioList({ scenarios, activeId }: Props) {
  return (
    <nav className="fc-pg-list" aria-label="Scenarios">
      {groupScenarios(scenarios).map((group) => {
        const Icon = GROUP_ICONS[group.name] ?? FileText;
        const holdsActive = group.items.some((item) => item.id === activeId);
        return (
          <details key={group.name} className="fc-pg-list__group" open={holdsActive || undefined}>
            <summary className="fc-pg-list__heading">
              <Icon className="fc-pg-list__icon" size={16} strokeWidth={1.75} aria-hidden="true" />
              <span className="fc-pg-list__name">{group.name}</span>
              <span className="fc-pg-list__count">{group.items.length}</span>
              <ChevronRight className="fc-pg-list__chevron" size={14} aria-hidden="true" />
            </summary>
            <ul className="fc-pg-list__items">
              {group.items.map((item) => {
                const active = item.id === activeId;
                return (
                  <li key={item.id}>
                    <Link
                      href={scenarioHref(item.id)}
                      className="fc-pg-list__item"
                      aria-current={active ? "page" : undefined}
                      aria-label={item.label === item.title ? undefined : item.title}
                    >
                      <span className="fc-pg-list__label">{item.label}</span>
                      {active && item.description && (
                        <span className="fc-pg-list__desc">{item.description}</span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </details>
        );
      })}
    </nav>
  );
}
