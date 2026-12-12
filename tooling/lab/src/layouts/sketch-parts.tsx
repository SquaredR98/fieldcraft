import type { ReactNode } from "react";
import type { Question, Section } from "@squaredr/fieldcraft";

// The pieces wireframes are drawn from: a field's label and a stand-in for its
// control, placed by natural size (react-layouts.md §3a).

type Size = "compact" | "regular" | "wide";

const COMPACT = new Set(["number", "date", "time", "phone", "boolean", "rating", "country_select"]);
const WIDE = new Set([
  "long_text",
  "file_upload",
  "image_capture",
  "address",
  "payment",
  "signature",
  "matrix",
  "repeater",
  "multi_select",
  "nps",
  "consent",
]);
/** Spans out of 12: three regular fields share a row, wide ones take it. */
const SPAN: Record<Size, number> = { compact: 3, regular: 4, wide: 12 };

function sizeOf(type: string): Size {
  if (COMPACT.has(type)) {
    return "compact";
  }
  return WIDE.has(type) ? "wide" : "regular";
}

export const optionLabels = (q: Question) => (q.options ?? []).map((o) => o.label);

const letter = (i: number) => String.fromCharCode(65 + i);

function Choices({ q, large }: { q: Question; large?: boolean }) {
  const options = optionLabels(q);
  if (large) {
    return (
      <span className="fc-lab-sk__cards">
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
    <span className="fc-lab-sk__chips">
      {options.map((o) => (
        <i key={o}>{o}</i>
      ))}
    </span>
  );
}

const drop = (text: string) => <span className="fc-lab-sk__drop">{text}</span>;

/** Stand-ins by field type. Anything not listed is a plain input box. */
const CONTROLS: Record<string, (q: Question, large?: boolean) => ReactNode> = {
  long_text: () => <span className="fc-lab-sk__box fc-lab-sk__box--tall" />,
  file_upload: () => drop("Drop files here"),
  image_capture: () => drop("Take or drop a photo"),
  consent: (q) => (
    <span className="fc-lab-sk__check">
      <i /> {q.label}
    </span>
  ),
  boolean: () => (
    <span className="fc-lab-sk__toggle">
      <i />
    </span>
  ),
  nps: () => (
    <span className="fc-lab-sk__scale">
      {Array.from({ length: 11 }, (_, n) => (
        <i key={n}>{n}</i>
      ))}
    </span>
  ),
  rating: () => <span className="fc-lab-sk__stars">★★★★★</span>,
  single_select: (q, large) => <Choices q={q} large={large} />,
  multi_select: (q, large) => <Choices q={q} large={large} />,
  dropdown: (q) => (
    <span className="fc-lab-sk__box fc-lab-sk__box--select">{optionLabels(q)[0] ?? "Select"}</span>
  ),
};

export function Control({ q, large }: { q: Question; large?: boolean }) {
  const draw = CONTROLS[q.type];
  if (draw) {
    return <>{draw(q, large)}</>;
  }
  return <span className={large ? "fc-lab-sk__box fc-lab-sk__box--large" : "fc-lab-sk__box"} />;
}

function Field({ q, grid }: { q: Question; grid?: boolean }) {
  const size = sizeOf(q.type);
  return (
    <div
      className="fc-lab-sk__field"
      style={{ gridColumn: `span ${grid ? SPAN[size] : 12}` }}
      data-size={grid ? size : undefined}
    >
      {q.type !== "consent" && (
        <span className="fc-lab-sk__label">
          {q.label}
          {q.required && <em> *</em>}
        </span>
      )}
      <Control q={q} />
    </div>
  );
}

/** A section's fields: stacked, or placed on the 12-column grid. */
export function Fields({ section, grid }: { section: Section; grid?: boolean }) {
  return (
    <div className={grid ? "fc-lab-sk__grid" : "fc-lab-sk__stack"}>
      {section.questions.map((q) => (
        <Field key={q.id} q={q} grid={grid} />
      ))}
    </div>
  );
}

export function Button({ children, primary }: { children: ReactNode; primary?: boolean }) {
  return (
    <span className={primary ? "fc-lab-sk__btn fc-lab-sk__btn--primary" : "fc-lab-sk__btn"}>
      {children}
    </span>
  );
}

/** A plausible answer, for the review sketch. */
export function sample(q: Question): string {
  const options = optionLabels(q);
  if (options.length > 0) {
    return options[0];
  }
  const byType: Record<string, string> = {
    number: "24,000",
    consent: "Agreed",
    long_text: "Ibuprofen, 200 mg",
  };
  return byType[q.type] ?? "Ada Lovelace";
}
