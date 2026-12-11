import type { MapItem, MapSection } from "../../loading";

type Props = { sections: MapSection[] };

const LEGEND = [
  ["loaded", "Loaded"],
  ["loading", "On its way"],
  ["failed", "Failed"],
  ["none", "Never fetched"],
] as const;

function Chip({ item, section = false }: { item: MapItem; section?: boolean }) {
  return (
    <span
      className={section ? "fc-lab-chip fc-lab-chip--section" : "fc-lab-chip"}
      data-state={item.state}
      data-current={item.current}
      data-candidate={item.candidate}
    >
      {item.id}
    </span>
  );
}

/** Every section and question in the form, marked by whether its text was fetched. */
export function ContentMap({ sections }: Props) {
  return (
    <div className="fc-lab-map">
      <ul className="fc-lab-map__sections">
        {sections.map((section) => (
          <li key={section.id} className="fc-lab-map__section">
            <Chip item={section} section />
            <span className="fc-lab-map__items">
              {section.items.map((item) => (
                <Chip key={item.id} item={item} />
              ))}
            </span>
          </li>
        ))}
      </ul>
      <ul className="fc-lab-map__legend" aria-label="Legend">
        {LEGEND.map(([state, label]) => (
          <li key={state}>
            <i className="fc-lab-chip fc-lab-chip--swatch" data-state={state} aria-hidden="true" />
            {label}
          </li>
        ))}
        <li>
          <i className="fc-lab-chip fc-lab-chip--swatch" data-current="true" aria-hidden="true" />
          On screen
        </li>
        <li>
          <i className="fc-lab-chip fc-lab-chip--swatch" data-candidate="true" aria-hidden="true" />
          Could be next
        </li>
      </ul>
    </div>
  );
}
