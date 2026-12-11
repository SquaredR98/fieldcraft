import { Fragment, useMemo, useSyncExternalStore } from "react";
import type { FormEngine, FormState } from "@squaredr/fieldcraft-core";

type Props = { engine: FormEngine };

type Row = { key: string; value: string };

const json = (value: unknown) => JSON.stringify(value);

function rows(state: FormState): Row[] {
  return [
    { key: "currentSectionId", value: state.currentSectionId },
    { key: "currentQuestionId", value: state.currentQuestionId },
    {
      key: "questionPosition",
      value: `${state.currentQuestionIndex + 1} / ${state.totalVisibleQuestions}`,
    },
    { key: "footprint", value: json(state.footprint) },
    { key: "footprintIndex", value: String(state.footprintIndex) },
    { key: "canGoNextQuestion", value: String(state.canGoNextQuestion) },
    { key: "canGoPrevQuestion", value: String(state.canGoPrevQuestion) },
    { key: "canGoNext", value: String(state.canGoNext) },
    { key: "canGoPrev", value: String(state.canGoPrev) },
    { key: "visibleSectionIds", value: json(state.visibleSectionIds) },
    { key: "visitedSectionIds", value: json(state.visitedSectionIds) },
    // Unanswered fields hold undefined, which JSON leaves out.
    { key: "values", value: json(state.values) },
    { key: "errors", value: json(state.errors) },
    { key: "isSubmitting", value: String(state.isSubmitting) },
    { key: "isSubmitted", value: String(state.isSubmitted) },
  ];
}

/** Break opportunities after commas, so long values wrap between entries, not mid-word. */
function Breakable({ text }: { text: string }) {
  const parts = text.split(",");
  return (
    <>
      {parts.map((part, i) => (
        <Fragment key={i}>
          {part}
          {i < parts.length - 1 && (
            <>
              ,<wbr />
            </>
          )}
        </Fragment>
      ))}
    </>
  );
}

export function Inspector({ engine }: Props) {
  const subscribe = useMemo(() => (onChange: () => void) => engine.subscribe(onChange), [engine]);
  const getSnapshot = useMemo(() => () => engine.getState(), [engine]);
  const state = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  return (
    <section className="fc-lab-inspector" aria-label="Engine state">
      <h2 className="fc-lab-panel__title">Engine state</h2>
      <dl className="fc-lab-inspector__rows">
        {rows(state).map((row) => (
          <div key={row.key} className="fc-lab-inspector__row">
            <dt>{row.key}</dt>
            <dd data-key={row.key}>
              <Breakable text={row.value} />
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
