import { useMemo, useSyncExternalStore } from "react";
import type { FormEngine, FormEngineSchema, FormState } from "@squaredr/fieldcraft-core";
import { compile, type FormEngineSchema as FlowSchema } from "@squaredr/fieldcraft";

type Props = { engine: FormEngine; schema: FormEngineSchema };

type SectionStatus = "current" | "visited" | "skipped" | "hidden" | "ahead";

/** A section the path jumped over lies between visited ones but was never entered. */
function sectionStatus(id: string, state: FormState): SectionStatus {
  if (id === state.currentSectionId) {
    return "current";
  }
  if (state.visitedSectionIds.includes(id)) {
    return "visited";
  }
  const order = state.visibleSectionIds;
  if (!order.includes(id)) {
    return "hidden";
  }
  const visitedAt = state.visitedSectionIds.map((v) => order.indexOf(v));
  const lastVisited = Math.max(...visitedAt, order.indexOf(state.currentSectionId));
  return order.indexOf(id) < lastVisited ? "skipped" : "ahead";
}

function useEngineState(engine: FormEngine): FormState {
  const subscribe = useMemo(() => (onChange: () => void) => engine.subscribe(onChange), [engine]);
  const getSnapshot = useMemo(() => () => engine.getState(), [engine]);
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

function SectionTrack({ schema, state }: { schema: FormEngineSchema; state: FormState }) {
  return (
    <ol className="fc-present-track">
      {schema.sections.map((section) => (
        <li
          key={section.id}
          className="fc-present-track__item"
          data-status={sectionStatus(section.id, state)}
        >
          {section.title}
        </li>
      ))}
    </ol>
  );
}

function Footprint({ state }: { state: FormState }) {
  return (
    <ol className="fc-present-path">
      {state.footprint.map((id, i) => (
        <li key={`${id}-${i}`} className="fc-present-path__entry">
          {i > 0 && (
            <span className="fc-present-path__arrow" aria-hidden="true">
              →
            </span>
          )}
          <span
            className="fc-present-path__step"
            data-ahead={i > state.footprintIndex ? "1" : undefined}
            aria-current={i === state.footprintIndex ? "step" : undefined}
          >
            {id}
          </span>
        </li>
      ))}
    </ol>
  );
}

function JsonValue({ value }: { value: unknown }) {
  const kind = typeof value === "string" ? "string" : "literal";
  return <span className={`fc-present-json__${kind}`}>{JSON.stringify(value)}</span>;
}

/** Answered values only, as JSON. Strings are amber, per the brand. */
function Values({ state }: { state: FormState }) {
  const answered = Object.entries(state.values).filter(([, v]) => v !== undefined && v !== "");
  if (answered.length === 0) {
    return <p className="fc-present-json fc-present-json--empty">{"{ }"}</p>;
  }
  return (
    <pre className="fc-present-json">
      {"{\n"}
      {answered.map(([key, value], i) => (
        <span key={key}>
          {"  "}
          <span className="fc-present-json__key">{JSON.stringify(key)}</span>
          {": "}
          <JsonValue value={value} />
          {i < answered.length - 1 ? ",\n" : "\n"}
        </span>
      ))}
      {"}"}
    </pre>
  );
}

function tokenKind(isString: boolean, isKey: boolean): "key" | "string" | "plain" {
  if (!isString) {
    return "plain";
  }
  return isKey ? "key" : "string";
}

/** Compact JSON with brand colouring: keys in ink, string values amber, the rest teal. */
function CompactJson({ value }: { value: unknown }) {
  const parts = JSON.stringify(value).split(/("(?:[^"\\]|\\.)*")/);
  return (
    <code className="fc-present-json fc-present-json--inline">
      {parts.map((part, i) => {
        const isString = i % 2 === 1;
        const isKey = isString && parts[i + 1]?.startsWith(":");
        const kind = tokenKind(isString, isKey);
        return (
          <span key={i} className={`fc-present-json__${kind}`}>
            {part}
          </span>
        );
      })}
    </code>
  );
}

/** What the 2.0 engine works from for the current step: its entry in the flow map. */
function FlowEntry({ schema, state }: { schema: FormEngineSchema; state: FormState }) {
  const flow = useMemo(() => compile(schema as unknown as FlowSchema).flow, [schema]);
  const current = state.currentQuestionId || state.currentSectionId;
  const index = flow.k.indexOf(current);
  const entry = flow.q.find((q) => q.i === index) ?? flow.s.find((s) => s.i === index);
  return entry ? <CompactJson value={entry} /> : null;
}

export function EnginePanel({ engine, schema }: Props) {
  const state = useEngineState(engine);
  return (
    <div className="fc-present-engine">
      <div className="fc-present-engine__group">
        <span className="fc-present-label">Sections</span>
        <SectionTrack schema={schema} state={state} />
      </div>
      <div className="fc-present-engine__group">
        <span className="fc-present-label">Footprint</span>
        <Footprint state={state} />
      </div>
      <div className="fc-present-engine__group fc-present-engine__group--detail">
        <span className="fc-present-label">Values</span>
        <Values state={state} />
      </div>
      <div className="fc-present-engine__group fc-present-engine__group--detail">
        <span className="fc-present-label">Flow map · this step</span>
        <FlowEntry schema={schema} state={state} />
      </div>
    </div>
  );
}
