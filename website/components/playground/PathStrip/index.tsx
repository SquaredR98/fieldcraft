"use client";

import type { FormEngine, FormEngineSchema } from "@squaredr/fieldcraft";
import { useEngineState } from "@/hooks/playground/useEngineState";
import type { Flow } from "@/hooks/playground/useFlow";
import { pathModel, type PlaceStatus } from "@/utils/playground/path-model";
import "./styles.css";

type Props = { engine: FormEngine; schema: FormEngineSchema; via: Flow["via"]; title: string };

const WORDS: Record<PlaceStatus, string> = {
  current: "you are here",
  visited: "visited",
  ahead: "ahead",
  abandoned: "left the path",
  "not-taken": "not reached",
  hidden: "skipped by logic",
};

export function PathStrip({ engine, schema, via, title }: Props) {
  const state = useEngineState(engine);
  const model = pathModel(schema, state, (id) => engine.isFieldVisible(id));

  const places =
    model.mode === "conversational"
      ? model.sections.flatMap((s) =>
          s.questions
            .filter((q) => !q.display)
            .map((q) => ({ id: q.id, label: q.label, status: s.status === "hidden" ? "hidden" : q.status })),
        )
      : model.sections.map((s) => ({ id: s.id, label: s.title, status: s.status }));

  return (
    <nav className="fc-pg-path" aria-label="Path">
      <span className="fc-pg-path__title">{title}</span>
      {model.mode === "classic" ? (
        <span className="fc-pg-path__note">Classic shows every section at once, so there is no path.</span>
      ) : (
        <ol className="fc-pg-path__list">
          {places.map((place) => {
            const current = place.status === "current";
            const open = !current && engine.canGoToStep(place.id);
            return (
              <li key={place.id}>
                <button
                  type="button"
                  className="fc-pg-path__chip"
                  data-status={place.status}
                  aria-current={current ? "step" : undefined}
                  disabled={!open}
                  title={open ? "Go back to this step through engine.goToStep" : undefined}
                  onClick={() => via("path", `goToStep("${place.id}")`, () => engine.goToStep(place.id))}
                >
                  <span className="fc-pg-path__label">{place.label}</span>
                  <span className="fc-pg-path__status">{WORDS[place.status as PlaceStatus]}</span>
                </button>
              </li>
            );
          })}
        </ol>
      )}
    </nav>
  );
}
