import { useCallback, useEffect, useState } from "react";
import {
  FormRenderer,
  layouts,
  useEngine,
  useEngineState,
  type Layout,
  type LayoutName,
} from "@squaredr/fieldcraft/react";
import type { FormEngine, FormEngineSchema } from "@squaredr/fieldcraft";
import { BrandMark } from "../present/BrandMark";
import { labThemes } from "../labTheme";
import { useColorScheme } from "../useColorScheme";
import { LAYOUTS, type LayoutEntry, type UseCase } from "./catalog";
import { LayoutSketch } from "./LayoutSketch";

// The /layouts route: each planned layout, what it is for, and real forms to
// judge it by. Built layouts run the live renderer; planned ones show a
// wireframe drawn from the same schema, labelled as such.

type Selection = { layout: LayoutEntry; useCase: UseCase };

function select(layoutId: string | null, caseId: string | null): Selection {
  const layout = LAYOUTS.find((l) => l.id === layoutId) ?? LAYOUTS[0];
  const useCase = layout.useCases.find((u) => u.id === caseId) ?? layout.useCases[0];
  return { layout, useCase };
}

function fromUrl(): Selection {
  const params = new URLSearchParams(window.location.search);
  return select(params.get("layout"), params.get("case"));
}

function writeUrl({ layout, useCase }: Selection): void {
  const url = new URL(window.location.href);
  url.searchParams.set("layout", layout.id);
  url.searchParams.set("case", useCase.id);
  window.history.replaceState(window.history.state, "", url);
}

const FLOW: Record<LayoutEntry["flow"], string> = {
  classic: "Classic (all at once)",
  stepped: "Stepped (a section per step)",
  conversational: "Conversational (a question per step)",
  any: "Any display mode",
};

function Rail({ current, onChoose }: { current: string; onChoose: (id: string) => void }) {
  return (
    <nav className="fc-lab-lay__rail" aria-label="Layouts">
      {LAYOUTS.map((l) => (
        <button
          key={l.id}
          type="button"
          className="fc-lab-lay__item"
          aria-current={l.id === current ? "true" : undefined}
          onClick={() => onChoose(l.id)}
        >
          <span className="fc-lab-lay__item-name">{l.name}</span>
          <span className="fc-lab-lay__pill" data-status={l.status}>
            {l.status === "built" ? "Built" : l.milestone}
          </span>
        </button>
      ))}
    </nav>
  );
}

function Intro({ layout }: { layout: LayoutEntry }) {
  const built = layout.status === "built";
  return (
    <header className="fc-lab-lay__head">
      <div className="fc-lab-lay__title">
        <h1>{layout.name}</h1>
        <span className="fc-lab-lay__pill" data-status={layout.status}>
          {built ? "Built · live renderer" : `Planned · ${layout.milestone}`}
        </span>
      </div>
      <p className="fc-lab-lay__summary">{layout.summary}</p>
      <dl className="fc-lab-lay__facts">
        <div>
          <dt>Pairs with</dt>
          <dd>{FLOW[layout.flow]}</dd>
        </div>
        <div>
          <dt>The frame</dt>
          <dd>
            <ul>
              {layout.frame.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
          </dd>
        </div>
      </dl>
    </header>
  );
}

type CasesProps = { layout: LayoutEntry; current: UseCase; onChoose: (caseId: string) => void };

function CaseTabs({ layout, current, onChoose }: CasesProps) {
  return (
    <div className="fc-lab-lay__cases" role="tablist" aria-label="Use cases">
      {layout.useCases.map((u) => (
        <button
          key={u.id}
          type="button"
          role="tab"
          aria-selected={u.id === current.id}
          className="fc-lab-lay__case"
          onClick={() => onChoose(u.id)}
        >
          {u.title}
        </button>
      ))}
    </div>
  );
}

function CaseNote({ useCase }: { useCase: UseCase }) {
  return (
    <section className="fc-lab-lay__usecase" aria-label="This use case">
      <h2>{useCase.title}</h2>
      <dl>
        <dt>Who</dt>
        <dd>{useCase.context}</dd>
        <dt>Why this layout</dt>
        <dd>{useCase.why}</dd>
      </dl>
    </section>
  );
}

type LiveFormProps = {
  schema: FormEngineSchema;
  layout: Layout;
  onEngine: (engine: FormEngine) => void;
};

function LiveForm({ schema, layout, onEngine }: LiveFormProps) {
  const engine = useEngine(schema, { telemetry: false });
  useEffect(() => onEngine(engine), [engine, onEngine]);
  const scheme = useColorScheme();
  // The Lab's own theme draws sections flat; here the card is the point.
  const base = labThemes[scheme];
  const theme = { ...base, layout: { ...base.layout, sectionLayout: "card" as const } };
  return <FormRenderer engine={engine} layout={layout} theme={theme} />;
}

/** What the live form stores, as it changes: the panel for testing fields. */
function StoredValues({ engine }: { engine: FormEngine }) {
  const values = useEngineState(engine, (state) => state.values);
  return (
    <section className="fc-lab-lay__values" aria-label="Stored values">
      <h2>Stored values</h2>
      <pre>{JSON.stringify(values, null, 2)}</pre>
    </section>
  );
}

function Stage({ layout, useCase, onEngine }: Selection & { onEngine: (e: FormEngine) => void }) {
  if (layout.status === "built") {
    return (
      <div className="fc-lab-lay__stage" data-built>
        <div className="fc-lab-lay__live" data-layout={layout.id}>
          <LiveForm
            key={`${layout.id}/${useCase.id}`}
            schema={useCase.schema}
            layout={{ ...layouts[layout.id as LayoutName], ...useCase.layout }}
            onEngine={onEngine}
          />
        </div>
      </div>
    );
  }
  return (
    <div className="fc-lab-lay__stage">
      <p className="fc-lab-lay__notice">
        Wireframe of a planned layout ({layout.milestone}), drawn from this use case&apos;s schema.
        Not the renderer.
      </p>
      <LayoutSketch layoutId={layout.id} schema={useCase.schema} variant={useCase.sketch} />
    </div>
  );
}

export function LayoutsView({ syncUrl = true }: { syncUrl?: boolean }) {
  const scheme = useColorScheme();
  const [engine, setEngine] = useState<FormEngine | null>(null);
  const [selection, setSelection] = useState<Selection>(() =>
    syncUrl ? fromUrl() : select(null, null),
  );

  const choose = useCallback(
    (layoutId: string, caseId?: string) => {
      const next = select(layoutId, caseId ?? null);
      setSelection(next);
      if (syncUrl) {
        writeUrl(next);
      }
    },
    [syncUrl],
  );

  const { layout, useCase } = selection;
  return (
    <div className="fc-lab fc-lab--layouts" data-scheme={scheme}>
      <div className="fc-lab-header">
        <div className="fc-lab-header__brand">
          <BrandMark />
          <span className="fc-lab-header__tool">Lab · Layouts</span>
        </div>
        {syncUrl && (
          <a className="fc-lab-btn" href="/">
            Scenarios
          </a>
        )}
      </div>
      <Rail current={layout.id} onChoose={(id) => choose(id)} />
      <main className="fc-lab-lay__main">
        <CaseTabs layout={layout} current={useCase} onChoose={(id) => choose(layout.id, id)} />
        <div className="fc-lab-lay__panel" role="tabpanel" aria-label={useCase.title}>
          <Stage layout={layout} useCase={useCase} onEngine={setEngine} />
        </div>
      </main>
      <aside className="fc-lab-lay__aside" aria-label="About this layout">
        <Intro layout={layout} />
        <CaseNote useCase={useCase} />
        {engine && layout.status === "built" && <StoredValues engine={engine} />}
      </aside>
    </div>
  );
}
