"use client";

import { useId, useState, type FormEvent } from "react";
import type { FormEngine } from "@squaredr/fieldcraft";
import type { Flow } from "@/hooks/playground/useFlow";
import { useMemoryUrl } from "@/hooks/playground/useMemoryUrl";
import "./styles.css";

type Props = { engine: FormEngine; via: Flow["via"] };
type Outcome = { link: string; opened: boolean } | null;

export function AddressBar({ engine, via }: Props) {
  const { address, openLink } = useMemoryUrl(engine);
  const [draft, setDraft] = useState("");
  const [outcome, setOutcome] = useState<Outcome>(null);
  const inputId = useId();

  const open = (event: FormEvent) => {
    event.preventDefault();
    const link = draft.trim();
    if (link) {
      let opened = false;
      via("url", `?step=${link}`, () => {
        opened = openLink(link);
      });
      setOutcome({ link, opened });
      setDraft("");
    }
  };

  return (
    <section className="fc-pg-address" aria-label="Step URL">
      <p className="fc-pg-address__url">
        <span className="fc-pg-address__label">URL</span>
        <code>?step={address ?? "—"}</code>
      </p>
      <form className="fc-pg-address__form" onSubmit={open}>
        <label htmlFor={inputId}>Open a link to a step</label>
        <input
          id={inputId}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="a step id"
          autoComplete="off"
          spellCheck={false}
        />
        <button type="submit" className="fc-pg-address__open">
          Open
        </button>
      </form>
      {outcome && (
        <p key={outcome.link + outcome.opened} className="fc-pg-address__outcome" role="status" data-opened={outcome.opened}>
          {outcome.opened
            ? `Opened “${outcome.link}”: it is on the respondent's path.`
            : `Refused “${outcome.link}”: not reached, hidden, or past an invalid step. The URL was put back.`}
        </p>
      )}
    </section>
  );
}
