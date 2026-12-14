import type { ReactNode } from "react";
import type { Question, Section } from "@squaredr/fieldcraft";
import { letter, optionLabels } from "@/utils/playground/sketch";



function Choices({ q, large }: { q: Question; large?: boolean }) {
  const options = optionLabels(q);
  if (large) {
    return (
      <span className="fc-pg-sk__cards">
        {options.map((o, i) => (
          <i key={o}>
            <b>{letter(i)}</b>
            {o}
          </i>
        ))}
      </span>
    );
  }
  return (
    <span className="fc-pg-sk__chips">
      {options.map((o) => (
        <i key={o}>{o}</i>
      ))}
    </span>
  );
}

const drop = (text: string) => <span className="fc-pg-sk__drop">{text}</span>;

// Anything not listed is a plain input box.
const CONTROLS: Record<string, (q: Question, large?: boolean) => ReactNode> = {
  long_text: () => <span className="fc-pg-sk__box fc-pg-sk__box--tall" />,
  file_upload: () => drop("Drop files here"),
  image_capture: () => drop("Take or drop a photo"),
  consent: (q) => (
    <span className="fc-pg-sk__check">
      <i /> {q.label}
    </span>
  ),
  boolean: () => (
    <span className="fc-pg-sk__toggle">
      <i />
    </span>
  ),
  nps: () => (
    <span className="fc-pg-sk__scale">
      {Array.from({ length: 11 }, (_, n) => (
        <i key={n}>{n}</i>
      ))}
    </span>
  ),
  rating: () => <span className="fc-pg-sk__stars">★★★★★</span>,
  single_select: (q, large) => <Choices q={q} large={large} />,
  multi_select: (q, large) => <Choices q={q} large={large} />,
  dropdown: (q) => (
    <span className="fc-pg-sk__box fc-pg-sk__box--select">{optionLabels(q)[0] ?? "Select"}</span>
  ),
};

export function Control({ q, large }: { q: Question; large?: boolean }) {
  const draw = CONTROLS[q.type];
  if (draw) {
    return <>{draw(q, large)}</>;
  }
  return <span className={large ? "fc-pg-sk__box fc-pg-sk__box--large" : "fc-pg-sk__box"} />;
}

function Field({ q }: { q: Question }) {
  return (
    <div className="fc-pg-sk__field">
      {q.type !== "consent" && (
        <span className="fc-pg-sk__label">
          {q.label}
          {q.required && <em> *</em>}
        </span>
      )}
      <Control q={q} />
    </div>
  );
}

export function Fields({ section }: { section: Section }) {
  return (
    <div className="fc-pg-sk__stack">
      {section.questions.map((q) => (
        <Field key={q.id} q={q} />
      ))}
    </div>
  );
}

export function Button({ children, primary }: { children: ReactNode; primary?: boolean }) {
  return (
    <span className={primary ? "fc-pg-sk__btn fc-pg-sk__btn--primary" : "fc-pg-sk__btn"}>
      {children}
    </span>
  );
}
