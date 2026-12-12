import * as React from "react";
import { CheckIcon, ChevronDownIcon } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "./popover";
import { cn } from "../../utils/cn";

export type ComboboxItem = {
  value: string;
  label: string;
  /** Shown before the label, for example a flag. Not part of the search. */
  leading?: React.ReactNode;
};

type ComboboxProps = {
  /** The trigger's id, so the field's <label for> names it. */
  id: string;
  items: ComboboxItem[];
  value?: string;
  onChange: (value: string) => void;
  placeholder: string;
  /** The search box's accessible name, e.g. "Search countries". */
  searchLabel: string;
  emptyText: string;
  /** Draw a rule before this item (for example after priority entries). */
  separatorBefore?: number;
  disabled?: boolean;
  /** How the trigger shows the selected item. Default: its leading part and label. */
  renderSelected?: (item: ComboboxItem) => React.ReactNode;
  /** Replaces the trigger's field look, e.g. to sit inside an InputGroup prefix. */
  triggerClassName?: string;
  "aria-label"?: string;
  onBlur?: () => void;
  onFocus?: () => void;
  "aria-describedby"?: string;
  "aria-invalid"?: true;
  "aria-required"?: true;
};

/**
 * How well an item matches, lower is better; null when it does not. Names
 * that start with the text come first, then names with a word that starts
 * with it, then names that contain it; an exact code ("GB") also matches.
 */
function rank(item: ComboboxItem, q: string): number | null {
  const label = item.label.toLowerCase();
  if (label.startsWith(q) || item.value.toLowerCase() === q) return 0;
  if (label.split(/[\s,(-]+/).some((word) => word.startsWith(q))) return 1;
  return label.includes(q) ? 2 : null;
}

function filterItems(items: ComboboxItem[], query: string): ComboboxItem[] {
  const q = query.trim().toLowerCase();
  if (q === "") return items;
  return items
    .map((item, index) => ({ item, index, score: rank(item, q) }))
    .filter(
      (entry): entry is { item: ComboboxItem; index: number; score: number } =>
        entry.score !== null,
    )
    .sort((a, b) => a.score - b.score || a.index - b.index)
    .map((entry) => entry.item);
}

/**
 * A searchable list (ARIA combobox pattern). The trigger opens a popover
 * whose search box filters a listbox; arrow keys move the active option,
 * which the search box announces through aria-activedescendant; Enter picks
 * it; Escape closes and returns focus to the trigger.
 */
export function Combobox({
  id,
  items,
  value,
  onChange,
  placeholder,
  searchLabel,
  emptyText,
  separatorBefore,
  disabled,
  renderSelected,
  triggerClassName,
  onBlur,
  onFocus,
  ...aria
}: ComboboxProps) {
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [active, setActive] = React.useState(0);
  const listId = `${id}-listbox`;
  const optionId = (i: number) => `${id}-option-${i}`;

  const shown = React.useMemo(() => filterItems(items, query), [items, query]);
  const selected = items.find((item) => item.value === value);

  React.useEffect(() => {
    if (!open) return;
    document.getElementById(optionId(active))?.scrollIntoView({ block: "nearest" });
  }, [active, open]); // eslint-disable-line react-hooks/exhaustive-deps

  const changeOpen = (next: boolean) => {
    setOpen(next);
    setQuery("");
    setActive(0);
  };

  const pick = (item: ComboboxItem | undefined) => {
    if (!item) return;
    onChange(item.value);
    changeOpen(false);
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    const last = shown.length - 1;
    const moves: Record<string, number> = {
      ArrowDown: Math.min(active + 1, last),
      ArrowUp: Math.max(active - 1, 0),
      Home: 0,
      End: last,
    };
    if (event.key in moves) {
      event.preventDefault();
      setActive(Math.max(moves[event.key], 0));
    } else if (event.key === "Enter") {
      event.preventDefault();
      pick(shown[active]);
    }
  };

  return (
    <Popover open={open} onOpenChange={changeOpen}>
      <PopoverTrigger asChild>
        <button
          id={id}
          type="button"
          role="combobox"
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={open ? listId : undefined}
          disabled={disabled}
          onBlur={onBlur}
          onFocus={onFocus}
          data-slot="combobox-trigger"
          className={
            triggerClassName ??
            cn(
              "flex h-9 w-full items-center justify-between gap-2 rounded-md border border-input bg-[var(--input-background,transparent)] px-3 py-2 text-sm shadow-xs outline-none transition-[color,box-shadow]",
              "focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-invalid:border-destructive disabled:cursor-not-allowed disabled:opacity-50",
            )
          }
          {...aria}
        >
          <span
            className={cn(
              "flex min-w-0 items-center gap-2 truncate",
              !selected && "text-muted-foreground",
            )}
          >
            {selected && renderSelected ? (
              renderSelected(selected)
            ) : (
              <>
                {selected?.leading}
                {selected ? selected.label : placeholder}
              </>
            )}
          </span>
          <ChevronDownIcon className="size-4 shrink-0 opacity-50" aria-hidden="true" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        className="w-[var(--radix-popover-trigger-width)] min-w-64 p-0"
        align="start"
        data-slot="combobox-content"
      >
        <input
          role="combobox"
          aria-label={searchLabel}
          aria-expanded="true"
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={shown.length > 0 ? optionId(active) : undefined}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setActive(0);
          }}
          onKeyDown={onKeyDown}
          placeholder={searchLabel}
          className="w-full border-b border-border bg-transparent px-3 py-2 text-sm outline-none placeholder:text-muted-foreground"
        />
        <ul
          role="listbox"
          id={listId}
          aria-label={searchLabel}
          className="max-h-72 overflow-y-auto p-1"
        >
          {shown.map((item, i) => (
            <li
              key={item.value}
              id={optionId(i)}
              role="option"
              aria-selected={item.value === value}
              data-active={i === active || undefined}
              onMouseMove={() => setActive(i)}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => pick(item)}
              className={cn(
                "flex cursor-default items-center gap-2 rounded-sm px-2 py-1.5 text-sm select-none",
                // Tinted from the primary colour: some themes set the accent
                // to the popover's own colour, which made the highlight invisible.
                "data-[active]:bg-[color-mix(in_srgb,var(--primary)_14%,transparent)]",
                query === "" &&
                  i === separatorBefore &&
                  i > 0 &&
                  "mt-1 border-t border-border pt-2",
              )}
            >
              {item.leading}
              <span className="flex-1 truncate">{item.label}</span>
              {item.value === value && <CheckIcon className="size-4" aria-hidden="true" />}
            </li>
          ))}
        </ul>
        {shown.length === 0 && (
          <p className="px-3 py-2 text-sm text-muted-foreground" role="status">
            {emptyText}
          </p>
        )}
      </PopoverContent>
    </Popover>
  );
}
