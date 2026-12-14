import Link from "next/link";
import { LAYOUTS } from "@/lib/playground/layout-catalog";
import { layoutHref } from "@/utils/playground/route";
import "./styles.css";

type Props = { activeId: string };

export function LayoutList({ activeId }: Props) {
  return (
    <nav className="fc-pg-layouts" aria-label="Layouts">
      {LAYOUTS.map((l) => {
        const active = l.id === activeId;
        return (
          <Link
            key={l.id}
            href={layoutHref(l.id)}
            className="fc-pg-layouts__item"
            aria-current={active ? "page" : undefined}
          >
            <span className="fc-pg-layouts__row">
              <span className="fc-pg-layouts__name">{l.name}</span>
              <span className="fc-pg-layouts__pill" data-status={l.status}>
                {l.status === "built" ? "Built" : l.milestone}
              </span>
            </span>
            {active && <span className="fc-pg-layouts__summary">{l.summary}</span>}
          </Link>
        );
      })}
    </nav>
  );
}
