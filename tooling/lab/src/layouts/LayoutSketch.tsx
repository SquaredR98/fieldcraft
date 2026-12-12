import type { ReactElement } from "react";
import type { FormEngineSchema } from "@squaredr/fieldcraft";
import { Button, Control, Fields, sample } from "./sketch-parts";

// Wireframes of layouts that are planned, not built. Drawn from the use case's
// real schema, so the sketch shows that form's actual fields and sections.
// Never the renderer: the page labels every sketch as a wireframe.

type Props = { schema: FormEngineSchema; variant?: "drawer" };

function SpreadSketch({ schema }: Props) {
  return (
    <div className="fc-lab-sk fc-lab-sk--spread">
      <div className="fc-lab-sk__pagebar">
        <strong>{schema.title}</strong>
        <span>Unsaved changes</span>
      </div>
      <div className="fc-lab-sk__body">
        {schema.sections.map((s) => (
          <div key={s.id} className="fc-lab-sk__group">
            <span className="fc-lab-sk__compact-title">{s.title}</span>
            <Fields section={s} grid />
          </div>
        ))}
      </div>
      <div className="fc-lab-sk__savebar">
        <Button>Discard</Button>
        <Button primary>Save</Button>
      </div>
    </div>
  );
}

function ShellSketch({ schema }: Props) {
  const first = schema.sections[0];
  const share = `${100 / schema.sections.length}%`;
  return (
    <div className="fc-lab-sk__device">
      <div className="fc-lab-sk fc-lab-sk--shell">
        <div className="fc-lab-sk__shellhead">
          <span>←</span>
          <strong>{schema.title}</strong>
          <span>1/{schema.sections.length}</span>
          <i className="fc-lab-sk__bar" style={{ ["--p" as string]: share }} />
        </div>
        <div className="fc-lab-sk__body">
          <h4>{first.title}</h4>
          <Fields section={first} />
        </div>
        <div className="fc-lab-sk__shellfoot">
          <span className="fc-lab-sk__btn fc-lab-sk__btn--primary fc-lab-sk__btn--block">
            Continue
          </span>
        </div>
      </div>
    </div>
  );
}

function FocusSketch({ schema }: Props) {
  const first = schema.sections[0];
  const question = first.questions[0];
  const count = question.options?.length ?? 0;
  const hint =
    count > 0 ? `Press A–${String.fromCharCode(64 + count)} or tap` : "Press Enter ↵ to continue";
  return (
    <div className="fc-lab-sk fc-lab-sk--focus">
      <div className="fc-lab-sk__chapters">
        {schema.sections.map((s, i) => (
          <i key={s.id} data-on={i === 0 || undefined}>
            {s.title}
          </i>
        ))}
      </div>
      <div className="fc-lab-sk__focusbody">
        <span className="fc-lab-sk__eyebrow">
          Part 1 of {schema.sections.length} · {first.title}
        </span>
        <h3>{question.label}</h3>
        <Control q={question} large />
        <span className="fc-lab-sk__hint">{hint}</span>
      </div>
    </div>
  );
}

function SplitSketch({ schema }: Props) {
  const first = schema.sections[0];
  return (
    <div className="fc-lab-sk fc-lab-sk--split">
      <aside>
        <span className="fc-lab-sk__eyebrow">Step 1 of {schema.sections.length}</span>
        <h3>{first.title}</h3>
        {first.description && <p>{first.description}</p>}
        <ol>
          {schema.sections.map((s, i) => (
            <li key={s.id} data-on={i === 0 || undefined}>
              {s.title}
            </li>
          ))}
        </ol>
      </aside>
      <div className="fc-lab-sk__body">
        <Fields section={first} />
        <div className="fc-lab-sk__nav">
          <Button primary>Next</Button>
        </div>
      </div>
    </div>
  );
}

const STEP_NOTE = { done: "Done", current: "In progress", ahead: "Not yet reachable" };

function stepState(index: number, currentIndex: number): keyof typeof STEP_NOTE {
  if (index < currentIndex) {
    return "done";
  }
  return index === currentIndex ? "current" : "ahead";
}

function StepperSketch({ schema }: Props) {
  const currentIndex = Math.min(1, schema.sections.length - 1);
  const current = schema.sections[currentIndex];
  return (
    <div className="fc-lab-sk fc-lab-sk--stepper">
      <ol>
        {schema.sections.map((s, i) => {
          const state = stepState(i, currentIndex);
          return (
            <li key={s.id} data-state={state}>
              <i>{state === "done" ? "✓" : i + 1}</i>
              <span>
                {s.title}
                <small>{STEP_NOTE[state]}</small>
              </span>
            </li>
          );
        })}
      </ol>
      <div className="fc-lab-sk__body">
        <h4>{current.title}</h4>
        <Fields section={current} />
        <div className="fc-lab-sk__nav">
          <Button>Back</Button>
          <Button primary>Next</Button>
        </div>
      </div>
    </div>
  );
}

function EmbedSketch({ schema }: Props) {
  return (
    <div className="fc-lab-sk fc-lab-sk--embed">
      <div className="fc-lab-sk__hostnav">
        <b>acme</b>
        <i />
        <i />
        <i />
      </div>
      <div className="fc-lab-sk__hostcopy">
        <h3>Talk to our team</h3>
        <i />
        <i />
        <i className="short" />
      </div>
      <div className="fc-lab-sk__embedded">
        <span className="fc-lab-sk__hostnote">
          The form: no card, no border, the page&apos;s own spacing
        </span>
        <Fields section={schema.sections[0]} />
        <Button primary>Send</Button>
      </div>
    </div>
  );
}

function DialogSketch({ schema, variant }: Props) {
  const first = schema.sections[0];
  return (
    <div className="fc-lab-sk fc-lab-sk--dialog" data-variant={variant}>
      <div className="fc-lab-sk__backdrop">
        <i />
        <i />
        <i />
        <i />
      </div>
      <div className="fc-lab-sk__modal" role="presentation">
        <div className="fc-lab-sk__modalhead">
          <strong>{first.title}</strong>
          <span>×</span>
        </div>
        <div className="fc-lab-sk__body">
          <Fields section={first} />
        </div>
        <div className="fc-lab-sk__modalfoot">
          <Button>Cancel</Button>
          <Button primary>{variant === "drawer" ? "Add" : "Send"}</Button>
        </div>
      </div>
    </div>
  );
}

function ReviewSketch({ schema }: Props) {
  return (
    <div className="fc-lab-sk fc-lab-sk--review">
      <h3>Check your answers</h3>
      {schema.sections.map((s) => (
        <dl key={s.id}>
          <dt>
            <strong>{s.title}</strong>
            <span>Edit</span>
          </dt>
          {s.questions.map((q) => (
            <dd key={q.id}>
              <span>{q.label}</span>
              <b>{sample(q)}</b>
            </dd>
          ))}
        </dl>
      ))}
      <span className="fc-lab-sk__btn fc-lab-sk__btn--primary fc-lab-sk__btn--block">Submit</span>
    </div>
  );
}

const SKETCHES: Record<string, (props: Props) => ReactElement> = {
  spread: SpreadSketch,
  "app-shell": ShellSketch,
  focus: FocusSketch,
  split: SplitSketch,
  stepper: StepperSketch,
  embed: EmbedSketch,
  dialog: DialogSketch,
  review: ReviewSketch,
};

export function LayoutSketch({ layoutId, schema, variant }: { layoutId: string } & Props) {
  const Sketch = SKETCHES[layoutId];
  return Sketch ? <Sketch schema={schema} variant={variant} /> : null;
}
