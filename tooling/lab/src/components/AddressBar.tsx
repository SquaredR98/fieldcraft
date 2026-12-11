import { useCallback, useId, useMemo, useRef, useState, type FormEvent } from "react";
import type { FormEngine } from "@squaredr/fieldcraft";
import { useStepUrl, type StepUrlOptions } from "@squaredr/fieldcraft/react";

type Outcome = { link: string; opened: boolean } | null;

const OPENED = (link: string) => `Opened “${link}”: it is on the respondent's path.`;
const REFUSED = (link: string) =>
  `Refused “${link}”: not reached, hidden, or past an invalid step. The URL was put back.`;

/**
 * An in-memory "URL" for useStepUrl: what it reads, writes and listens to.
 * `openLink` acts as if the page were opened at ?step=<link>, and reports
 * whether the guard let it through.
 */
function useMemoryUrl(engine: FormEngine) {
  const [address, setAddress] = useState<string | null>(null);
  const current = useRef<string | null>(null);
  const listeners = useRef(new Set<() => void>());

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

  const openLink = useCallback((link: string): boolean => {
    current.current = link;
    listeners.current.forEach((onChange) => onChange());
    setAddress(current.current);
    return current.current === link;
  }, []);

  return { address, openLink };
}

/**
 * The form's step URL, simulated (the Lab's own URL holds the scenario). It
 * runs the real useStepUrl, and lets you open a link to any step to see the
 * guard's answer.
 */
export function AddressBar({ engine }: { engine: FormEngine }) {
  const { address, openLink } = useMemoryUrl(engine);
  const [draft, setDraft] = useState("");
  const [outcome, setOutcome] = useState<Outcome>(null);
  const inputId = useId();

  const open = (event: FormEvent) => {
    event.preventDefault();
    const link = draft.trim();
    if (link) {
      setOutcome({ link, opened: openLink(link) });
      setDraft("");
    }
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
          {outcome.opened ? OPENED(outcome.link) : REFUSED(outcome.link)}
        </p>
      )}
    </section>
  );
}
