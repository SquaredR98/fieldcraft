import { useId, useMemo, useRef, useState, type FormEvent } from "react";
import type { FormEngine } from "@squaredr/fieldcraft";
import { useStepUrl, type StepUrlOptions } from "@squaredr/fieldcraft/react";

type Outcome = { link: string; opened: boolean } | null;

/**
 * The form's step URL, simulated (the Lab's own URL holds the scenario).
 * It runs the real useStepUrl with an in-memory address, and lets you open a
 * link to any step to see the guard's answer.
 */
export function AddressBar({ engine }: { engine: FormEngine }) {
  const [address, setAddress] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [outcome, setOutcome] = useState<Outcome>(null);
  const current = useRef<string | null>(null);
  const listeners = useRef(new Set<() => void>());
  const inputId = useId();

  // A memory "URL" for useStepUrl: what it reads, writes and listens to.
  const options = useMemo<StepUrlOptions>(
    () => ({
      read: () => current.current,
      write: (stepId) => {
        current.current = stepId;
        setAddress(stepId);
      },
      subscribe: (onChange) => {
        listeners.current.add(onChange);
        return () => listeners.current.delete(onChange);
      },
    }),
    [],
  );
  useStepUrl(engine, options);

  const open = (event: FormEvent) => {
    event.preventDefault();
    const link = draft.trim();
    if (!link) {
      return;
    }
    // As if the page were opened at ?step=<link>: the guard decides.
    current.current = link;
    listeners.current.forEach((onChange) => onChange());
    setAddress(current.current);
    setOutcome({ link, opened: current.current === link });
    setDraft("");
  };

  return (
    <section className="fc-lab-address" aria-label="Step URL">
      <p className="fc-lab-address__url">
        <span className="fc-lab-address__label">URL</span>
        <code>?step={address ?? "—"}</code>
      </p>
      <form className="fc-lab-address__form" onSubmit={open}>
        <label htmlFor={inputId}>Open a link to step</label>
        <input
          id={inputId}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="a step id"
          autoComplete="off"
          spellCheck={false}
        />
        <button type="submit" className="fc-lab-btn">
          Open
        </button>
      </form>
      {outcome && (
        <p className="fc-lab-address__outcome" role="status" data-opened={outcome.opened}>
          {outcome.opened
            ? `Opened “${outcome.link}”: it is on the respondent's path.`
            : `Refused “${outcome.link}”: not reached, hidden, or past an invalid step. The URL was put back.`}
        </p>
      )}
    </section>
  );
}
