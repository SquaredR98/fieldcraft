"use client";

import type { FormEngine, FormEngineTheme } from "@squaredr/fieldcraft";
import type { Stage } from "@/lib/playground/stage";
import type { LayoutPick } from "@/utils/playground/layout-selection";
import { LayoutSketch } from "../LayoutSketch";
import { LiveLayout } from "./LiveLayout";
import "./styles.css";

type Props = {
  pick: LayoutPick;
  onCase: (caseId: string) => void;
  theme: FormEngineTheme;
  stage: Stage;
  onEngine: (engine: FormEngine | null) => void;
};

export function LayoutsStage({ pick, onCase, theme, stage, onEngine }: Props) {
  const { layout, useCase } = pick;
  const built = layout.status === "built";
  return (
    <main className="fc-pg-lstage">
      <div className="fc-pg-lstage__cases" role="tablist" aria-label="Use cases">
        <span className="fc-pg-lstage__title">{layout.name}</span>
        {layout.useCases.map((u) => (
          <button
            key={u.id}
            type="button"
            role="tab"
            aria-selected={u.id === useCase.id}
            className="fc-pg-lstage__case"
            onClick={() => onCase(u.id)}
          >
            {u.title}
          </button>
        ))}
      </div>
      <div
        key={`${layout.id}/${useCase.id}`}
        className="fc-pg-lstage__canvas fc-pg-enter"
        role="tabpanel"
        aria-label={useCase.title}
      >
        {built ? (
          <LiveLayout pick={pick} theme={theme} stage={stage} onEngine={onEngine} />
        ) : (
          <div className="fc-pg-lstage__sketch">
            <p className="fc-pg-lstage__notice">
              Wireframe of a planned layout ({layout.milestone}), drawn from this use case&apos;s
              schema. Not the renderer.
            </p>
            <LayoutSketch layoutId={layout.id} schema={useCase.schema} variant={useCase.sketch} />
          </div>
        )}
      </div>
    </main>
  );
}
