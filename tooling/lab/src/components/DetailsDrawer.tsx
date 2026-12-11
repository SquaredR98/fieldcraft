import { useId, useState, type ReactNode } from "react";

export type DetailsTab = { id: string; label: string; content: ReactNode };

type Props = {
  tabs: DetailsTab[];
  /** The tab open at first. Without one, everything starts closed. */
  defaultTab?: string;
  /** Whether clicking the open tab closes it. A side panel keeps one open. */
  closable?: boolean;
};

/** Developer detail as tabs, one panel open at a time. */
export function DetailsDrawer({ tabs, defaultTab, closable = true }: Props) {
  const [open, setOpen] = useState<string | null>(defaultTab ?? null);
  const base = useId();

  return (
    <section className="fc-lab-drawer" aria-label="Details" data-open={open !== null}>
      <div className="fc-lab-drawer__bar">
        <h2 className="fc-lab-panel__title">Details</h2>
        <div role="tablist" aria-label="Details" className="fc-lab-drawer__tabs">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              id={`${base}-${tab.id}-tab`}
              aria-selected={open === tab.id}
              aria-controls={`${base}-${tab.id}`}
              className="fc-lab-drawer__tab"
              onClick={() => setOpen(open === tab.id && closable ? null : tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>
      {tabs.map((tab) => (
        <div
          key={tab.id}
          role="tabpanel"
          id={`${base}-${tab.id}`}
          aria-labelledby={`${base}-${tab.id}-tab`}
          hidden={open !== tab.id}
          className="fc-lab-drawer__panel"
        >
          {tab.content}
        </div>
      ))}
    </section>
  );
}
