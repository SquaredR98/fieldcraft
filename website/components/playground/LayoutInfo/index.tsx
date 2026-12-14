"use client";

import type { FormEngine } from "@squaredr/fieldcraft";
import { useEngineState } from "@/hooks/playground/useEngineState";
import type { LayoutEntry } from "@/lib/playground/layout-catalog";
import type { LayoutPick } from "@/utils/playground/layout-selection";
import { CodeBlock } from "../CodeBlock";
import "./styles.css";

type Props = { pick: LayoutPick; engine: FormEngine | null };

const FLOW: Record<LayoutEntry["flow"], string> = {
  classic: "Classic (all at once)",
  stepped: "Stepped (a section per step)",
  conversational: "Conversational (a question per step)",
  any: "Any display mode",
};

function StoredValues({ engine }: { engine: FormEngine }) {
  const { values } = useEngineState(engine);
  return <CodeBlock title="Stored values" sub="What the live form stores, as it changes." value={values} />;
}

export function LayoutInfo({ pick, engine }: Props) {
  const { layout, useCase } = pick;
  const built = layout.status === "built";
  return (
    <aside className="fc-pg-linfo" aria-label="About this layout">
      <section className="fc-pg-linfo__block">
        <span className="fc-pg-linfo__pill" data-status={layout.status}>
          {built ? "Built · live renderer" : `Planned · ${layout.milestone}`}
        </span>
        <h2 className="fc-pg-linfo__title">{layout.name}</h2>
        <dl className="fc-pg-linfo__facts">
          <dt>Pairs with</dt>
          <dd>{FLOW[layout.flow]}</dd>
          <dt>The frame</dt>
          <dd>
            <ul>
              {layout.frame.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
          </dd>
        </dl>
      </section>
      <section key={useCase.id} className="fc-pg-linfo__block fc-pg-linfo__case" aria-label="This use case">
        <h3 className="fc-pg-linfo__subtitle">{useCase.title}</h3>
        <dl className="fc-pg-linfo__facts">
          <dt>Who</dt>
          <dd>{useCase.context}</dd>
          <dt>Why this layout</dt>
          <dd>{useCase.why}</dd>
        </dl>
      </section>
      {built && engine && <StoredValues engine={engine} />}
    </aside>
  );
}
