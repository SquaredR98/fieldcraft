import type { Scenario } from "@squaredr/fieldcraft-scenarios";

const SEPARATOR = " · ";

export type ScenarioItem = { id: string; title: string; label: string; description?: string };
export type ScenarioGroup = { name: string; items: ScenarioItem[] };

/** "Jumps · no rules" is "no rules" in the Jumps group; a title with no prefix is in General. */
export function splitTitle(title: string): { group: string; label: string } {
  const at = title.indexOf(SEPARATOR);
  return at < 0
    ? { group: "General", label: title }
    : { group: title.slice(0, at), label: title.slice(at + SEPARATOR.length) };
}

export function groupScenarios(scenarios: Scenario[]): ScenarioGroup[] {
  const groups = new Map<string, ScenarioItem[]>();
  for (const s of scenarios) {
    const { group, label } = splitTitle(s.title);
    groups.set(group, [...(groups.get(group) ?? []), { id: s.id, title: s.title, label, description: s.description }]);
  }
  return [...groups].map(([name, items]) => ({ name, items }));
}
