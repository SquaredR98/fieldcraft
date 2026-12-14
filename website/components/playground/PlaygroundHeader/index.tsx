import type { ReactNode } from "react";
import Link from "next/link";
import { LayoutTemplate, Moon, PanelsTopLeft, Presentation, Sun } from "lucide-react";
import type { Scheme } from "@/lib/playground/theme";
import type { View } from "@/lib/playground/stage";
import { Segmented } from "../Segmented";
import "./styles.css";

type Props = {
  view: View;
  links: Record<View, string>;
  scheme: Scheme;
  onScheme: (scheme: Scheme) => void;
  tools: ReactNode;
};

const VIEWS = [
  { id: "studio" as const, label: "Studio", icon: PanelsTopLeft },
  { id: "present" as const, label: "Present", icon: Presentation },
  { id: "layouts" as const, label: "Layouts", icon: LayoutTemplate },
];
const SCHEMES = [
  { id: "light" as const, label: "Light", icon: Sun },
  { id: "dark" as const, label: "Dark", icon: Moon },
];

export function PlaygroundHeader({ view, links, scheme, onScheme, tools }: Props) {
  return (
    <div className="fc-pg-header">
      <div className="fc-pg-header__brand">
        <Link href="/" className="fc-pg-header__home" aria-label="FieldCraft home">
          <span className="fc-pg-header__mark" aria-hidden="true" />
        </Link>
        <span className="fc-pg-header__name">
          <Link href="/" className="fc-pg-header__title">
            FieldCraft <span className="fc-pg-header__tool">Playground</span>
          </Link>
          <Link href="/docs" className="fc-pg-header__tag">
            2.0 · Docs →
          </Link>
        </span>
      </div>
      <div className="fc-pg-header__controls">
        <Segmented
          label="View"
          options={VIEWS.map((v) => ({ ...v, href: links[v.id] }))}
          value={view}
        />
        <span className="fc-pg-header__divider" aria-hidden="true" />
        {tools}
        <span className="fc-pg-header__divider" aria-hidden="true" />
        <Segmented label="Colour scheme" options={SCHEMES} value={scheme} onPick={onScheme} />
      </div>
    </div>
  );
}
