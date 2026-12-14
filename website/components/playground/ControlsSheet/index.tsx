"use client";

import { useEffect, useState, type ReactNode } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import "./styles.css";

/** Phones: the playground's switches behind one floating button, opening as a sheet. */
export function ControlsSheet({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      {open && <button type="button" className="fc-pg-sheet-scrim" aria-label="Close controls" onClick={() => setOpen(false)} />}
      {open && (
        <div className="fc-pg-sheet" role="dialog" aria-modal="true" aria-label="Playground controls">
          <div className="fc-pg-sheet__head">
            <span className="fc-pg-eyebrow">Controls</span>
            <button type="button" className="fc-pg-icon-btn" aria-label="Close controls" onClick={() => setOpen(false)} autoFocus>
              <X size={16} strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>
          <div className="fc-pg-sheet__body">{children}</div>
        </div>
      )}
      <button
        type="button"
        className="fc-pg-fab"
        aria-label={open ? "Close controls" : "Open controls"}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        {open ? <X size={20} strokeWidth={2} aria-hidden="true" /> : <SlidersHorizontal size={20} strokeWidth={2} aria-hidden="true" />}
      </button>
    </>
  );
}
