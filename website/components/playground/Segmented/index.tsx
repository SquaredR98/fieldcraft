import type { LucideIcon } from "lucide-react";
import "./styles.css";

type Option<T> = { id: T; label: string; icon?: LucideIcon };

type Props<T extends string> = {
  label: string;
  options: Option<T>[];
  value: T;
  onPick: (id: T) => void;
};

export function Segmented<T extends string>({ label, options, value, onPick }: Props<T>) {
  return (
    <div className="fc-pg-seg" role="group" aria-label={label}>
      {options.map(({ id, label: name, icon: Icon }) => (
        <button
          key={id}
          type="button"
          className="fc-pg-seg__item"
          data-icon={Icon ? "" : undefined}
          aria-pressed={id === value}
          aria-label={Icon ? name : undefined}
          title={Icon ? name : undefined}
          onClick={() => onPick(id)}
        >
          {Icon ? <Icon size={16} strokeWidth={1.75} aria-hidden="true" /> : name}
        </button>
      ))}
    </div>
  );
}
