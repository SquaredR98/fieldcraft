import type { ReactNode } from "react";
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
  /** The stage's own controls (device, layout, restart). */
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

/** Every switch in the playground: in the header on wide screens, in the floating sheet on phones. */
export function PlaygroundControls({ view, links, scheme, onScheme, tools }: Props) {
  return (
    <div className="fc-pg-switches">
      <Segmented label="View" options={VIEWS.map((v) => ({ ...v, href: links[v.id] }))} value={view} />
      <span className="fc-pg-switches__divider" aria-hidden="true" />
      {tools}
      <span className="fc-pg-switches__divider" aria-hidden="true" />
      <Segmented label="Colour scheme" options={SCHEMES} value={scheme} onPick={onScheme} />
    </div>
  );
}
