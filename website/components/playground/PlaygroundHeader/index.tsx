import type { ReactNode } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { LogoMark } from "@/components/shared/LogoMark";
import "./styles.css";

type Props = {
  /** The switches: here on wide screens, null on phones (they float there). */
  controls: ReactNode;
  /** Phones: the button that opens the scenario or layout list. Omitted where there is none. */
  menu?: { open: boolean; onToggle: () => void };
};

export function PlaygroundHeader({ controls, menu }: Props) {
  return (
    <div className="fc-pg-header">
      <div className="fc-pg-header__brand">
        {menu && (
          <button
            type="button"
            className="fc-pg-icon-btn fc-pg-header__menu"
            aria-label={menu.open ? "Close the list" : "Open the list"}
            aria-expanded={menu.open}
            onClick={menu.onToggle}
          >
            {menu.open ? (
              <X size={18} strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <Menu size={18} strokeWidth={1.75} aria-hidden="true" />
            )}
          </button>
        )}
        <Link href="/" className="fc-pg-header__home" aria-label="FieldCraft home">
          <LogoMark />
        </Link>
        <span className="fc-pg-header__name">
          <Link href="/" className="fc-pg-header__title">
            FieldCraft <span className="fc-pg-header__tool">Playground</span>
          </Link>
          <Link href="/docs" className="fc-pg-header__tag">
            2.0 · Docs →
          </Link>
        </span>
      </div>
      {controls}
    </div>
  );
}
