import type { MapItem, MapSection } from "@/utils/playground/loading";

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
      className={section ? "fc-pg-map__chip fc-pg-map__chip--section" : "fc-pg-map__chip"}
      data-state={item.state}
      data-current={item.current}
      data-candidate={item.candidate}
    >
      {item.id}
    </span>
  );
}

export function ContentMap({ sections }: Props) {
  return (
    <div className="fc-pg-map">
      <ul className="fc-pg-map__sections">
        {sections.map((section) => (
          <li key={section.id} className="fc-pg-map__section">
            <Chip item={section} section />
            <span className="fc-pg-map__items">
              {section.items.map((item) => (
                <Chip key={item.id} item={item} />
              ))}
            </span>
          </li>
        ))}
      </ul>
      <ul className="fc-pg-map__legend" aria-label="Legend">
        {LEGEND.map(([state, label]) => (
          <li key={state}>
            <i className="fc-pg-map__chip fc-pg-map__chip--swatch" data-state={state} aria-hidden="true" />
            {label}
          </li>
        ))}
        <li>
          <i className="fc-pg-map__chip fc-pg-map__chip--swatch" data-current="true" aria-hidden="true" />
          On screen
        </li>
        <li>
          <i className="fc-pg-map__chip fc-pg-map__chip--swatch" data-candidate="true" aria-hidden="true" />
          Could be next
        </li>
      </ul>
    </div>
  );
}
