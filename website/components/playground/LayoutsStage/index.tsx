"use client";

import Link from "next/link";
import type { FormEngine, FormEngineTheme } from "@squaredr/fieldcraft";
import type { Stage } from "@/lib/playground/stage";
import type { LayoutPick } from "@/utils/playground/layout-selection";
import { layoutHref } from "@/utils/playground/route";
import { LayoutSketch } from "../LayoutSketch";
import { LiveLayout } from "./LiveLayout";
import "./styles.css";

type Props = {
  pick: LayoutPick;
  theme: FormEngineTheme;
  stage: Stage;
  onEngine: (engine: FormEngine | null) => void;
};

export function LayoutsStage({ pick, theme, stage, onEngine }: Props) {
  const { layout, useCase } = pick;
  const built = layout.status === "built";
  return (
    <main className="fc-pg-lstage">
      <nav className="fc-pg-lstage__cases" aria-label="Use cases">
        <span className="fc-pg-lstage__title">{layout.name}</span>
        {layout.useCases.map((u) => (
          <Link
            key={u.id}
            href={layoutHref(layout.id, u.id)}
            aria-current={u.id === useCase.id ? "page" : undefined}
            className="fc-pg-lstage__case"
          >
            {u.title}
          </Link>
        ))}
      </nav>
      <div
        key={`${layout.id}/${useCase.id}`}
        className="fc-pg-lstage__canvas fc-pg-enter"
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
