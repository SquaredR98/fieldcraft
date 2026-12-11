import type { FormEngine, FormEngineSchema } from "@squaredr/fieldcraft";
import { pathModel, type MapQuestion, type MapSection, type PathModel } from "../../story";
import { useEngineState } from "../../useEngineState";

type Props = { engine: FormEngine; schema: FormEngineSchema };

const STATUS_WORDS: Record<MapSection["status"], string> = {
  current: "you are here",
  visited: "visited",
  ahead: "on the path ahead",
  abandoned: "abandoned branch",
  "not-taken": "not on the path",
  hidden: "hidden by an answer",
};

function Steps({ steps }: { steps: number[] }) {
  return (
    <>
      {steps.map((n) => (
        <span key={n} className="fc-lab-map2__step">
          {n}
        </span>
      ))}
    </>
  );
}

function Trail({ model }: { model: PathModel }) {
  if (model.mode === "classic") {
    return <p className="fc-lab-map2__empty">Classic mode shows every section at once: no path.</p>;
  }
  return (
    <ol className="fc-lab-map2__trail" aria-label="Path taken">
      {model.trail.map((entry, i) => (
        <li key={`${entry.id}-${i}`} data-status={entry.status}>
          <span className="fc-lab-map2__step">{i + 1}</span>
          {entry.label}
        </li>
      ))}
    </ol>
  );
}

function Question({ q }: { q: MapQuestion }) {
  return (
    <li className="fc-lab-map2__q" data-status={q.status} data-display={q.display || undefined}>
      <Steps steps={q.steps} />
      <span className="fc-lab-map2__q-label">{q.label}</span>
      {q.status === "hidden" && <em>hidden</em>}
    </li>
  );
}

/**
 * Sections off the path need one line; only the current one needs its rules.
 * Classic shows every section at once, so each keeps its questions.
 */
function detailOf(section: MapSection, mode: PathModel["mode"]): "full" | "path" | "line" {
  if (mode === "classic") {
    return "path";
  }
  if (section.status === "current") {
    return "full";
  }
  return section.status === "visited" || section.status === "ahead" ? "path" : "line";
}

function Exits({ section, takenOnly }: { section: MapSection; takenOnly: boolean }) {
  const exits = takenOnly ? section.exits.filter((e) => e.taken) : section.exits;
  if (exits.length === 0) {
    return null;
  }
  return (
    <ul className="fc-lab-map2__exits" aria-label={`Leaving ${section.title}`}>
      {exits.map((exit, i) => (
        <li key={i} data-taken={exit.taken || undefined}>
          <span className="fc-lab-map2__when">{exit.when}</span> → {exit.target}
          {exit.taken && <span className="fc-lab-map2__taken">taken</span>}
        </li>
      ))}
    </ul>
  );
}

function SectionCard({ section, mode }: { section: MapSection; mode: PathModel["mode"] }) {
  const detail = detailOf(section, mode);
  return (
    <li className="fc-lab-map2__section" data-status={section.status} data-detail={detail}>
      <div className="fc-lab-map2__head">
        <Steps steps={section.steps} />
        <strong>{section.title}</strong>
        <span className="fc-lab-map2__status">{STATUS_WORDS[section.status]}</span>
      </div>
      {detail !== "line" && (
        <ul className="fc-lab-map2__qs">
          {section.questions.map((q) => (
            <Question key={q.id} q={q} />
          ))}
        </ul>
      )}
      {detail !== "line" && mode !== "classic" && (
        <Exits section={section} takenOnly={detail === "path"} />
      )}
    </li>
  );
}

/** The form's sections and questions, with the respondent's path drawn on them. */
export function PathMap({ engine, schema }: Props) {
  const state = useEngineState(engine);
  const model = pathModel(schema, state, (id) => engine.isFieldVisible(id));
  const unit = model.mode === "conversational" ? "question" : "section";

  return (
    <section className="fc-lab-map2" aria-label="Path map">
      <h2 className="fc-lab-panel__title">Path · each step is a {unit}</h2>
      <Trail model={model} />
      <ol className="fc-lab-map2__sections">
        {model.sections.map((section) => (
          <SectionCard key={section.id} section={section} mode={model.mode} />
        ))}
      </ol>
    </section>
  );
}
