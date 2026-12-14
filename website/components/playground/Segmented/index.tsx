"use client";

import Link from "next/link";
import { track } from "@/utils/analytics/track";
import type { LucideIcon } from "lucide-react";
import "./styles.css";

type Option<T> = { id: T; label: string; icon?: LucideIcon; href?: string };

type Props<T extends string> = {
  label: string;
  options: Option<T>[];
  value: T;
  onPick?: (id: T) => void;
};

export function Segmented<T extends string>({ label, options, value, onPick }: Props<T>) {
  return (
    <div className="fc-pg-seg" role="group" aria-label={label}>
      {options.map(({ id, label: name, icon: Icon, href }) => {
        const on = id === value;
        const content = Icon ? <Icon size={16} strokeWidth={1.75} aria-hidden="true" /> : name;
        const shared = {
          className: "fc-pg-seg__item",
          "data-icon": Icon ? "" : undefined,
          "aria-label": Icon ? name : undefined,
          title: Icon ? name : undefined,
        };
        return href ? (
          <Link
            key={id}
            href={href}
            aria-current={on ? "page" : undefined}
            onClick={() => track({ name: "playground_change", control: label, value: id })}
            {...shared}
          >
            {content}
          </Link>
        ) : (
          <button
            key={id}
            type="button"
            aria-pressed={on}
            onClick={() => {
              track({ name: "playground_change", control: label, value: id });
              onPick?.(id);
            }}
            {...shared}
          >
            {content}
          </button>
        );
      })}
    </div>
  );
}
