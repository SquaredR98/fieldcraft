import type { CSSProperties, ReactNode } from "react";
import type { Question } from "@squaredr/fieldcraft";
import { cn } from "../utils/cn";
import { choiceKey, type ChoiceKeys } from "../utils/choice-keys";
import { ADDRESS_ROW_CLASS, addressLabelKey, addressLayout, type AddressPart } from "../utils/address-layout";
import { useReferenceData } from "../data/ReferenceDataContext";
import type { MessageKey } from "../messages/default-messages";

// Each shape repeats its real component's element classes, so it takes the
// same space; text is the real text, masked. A browser check compares every
// type with the real field (website /playground/skeleton-check).

type Text = (key: MessageKey) => string;

/** Text as it will read, hidden behind a shimmer: the same width and lines. */
export function Masked({ children, className }: { children: ReactNode; className?: string }) {
  // Text not here yet (lean engine) still takes a line, about a word wide.
  const empty = children === undefined || children === null || children === "";
  return <span className={cn("fc-skeleton fc-skeleton-text", className)}>{empty ? "\u00a0".repeat(14) : children}</span>;
}

/** A solid control (input, button), its real size. */
function Fill({ className, style, children }: { className?: string; style?: CSSProperties; children?: ReactNode }) {
  return (
    <div className={cn("fc-skeleton fc-skeleton-fill", className)} style={style}>
      {children}
    </div>
  );
}

/** A bordered container (an option row, a card), its real size. */
function Outline({ className, children, slot }: { className?: string; children?: ReactNode; slot?: string }) {
  return (
    <div className={cn("fc-skeleton-outline", className)} data-slot={slot}>
      {children}
    </div>
  );
}

type Config = Record<string, unknown> | undefined;
const num = (value: unknown, fallback: number) => (typeof value === "number" ? value : fallback);
const str = (value: unknown) => (typeof value === "string" ? value : undefined);

const INPUT = "h-9 w-full rounded-md border";
const CHOICE_LAYOUT: Record<string, string> = {
  vertical: "flex flex-col gap-2",
  horizontal: "flex flex-wrap gap-2",
  grid: "grid grid-cols-2 gap-2",
};

function Choices({ field, layout, keys, multi }: { field: Question; layout: string; keys: ChoiceKeys; multi: boolean }) {
  const config = field.config as Config;
  const options = field.options ?? [];
  const other = config?.allowOther === true ? [{ value: "__other__", label: str(config?.otherLabel) ?? "Other" }] : [];
  return (
    <div className={CHOICE_LAYOUT[str(config?.layout) ?? layout] ?? CHOICE_LAYOUT.vertical}>
      {[...options, ...other].map((option, index) => (
        <Outline
          key={String(option.value)}
          slot="skeleton-option"
          className="flex items-center gap-3 rounded-lg border px-4 py-3"
        >
          {choiceKey(keys, index) !== undefined && index < options.length && (
            <span className="fc-choice-key">{choiceKey(keys, index)}</span>
          )}
          <Outline className={cn("size-4 shrink-0 border", multi ? "rounded-[4px]" : "rounded-full")} />
          <div className="flex flex-col gap-0.5">
            <div className="flex items-center gap-2">
              <Masked className="text-sm font-medium">{option.label}</Masked>
            </div>
            {"helpText" in option && option.helpText && <Masked className="text-xs">{String(option.helpText)}</Masked>}
          </div>
        </Outline>
      ))}
    </div>
  );
}

/** Likert's choices: its options, else `config.labels`, as the field reads them. */
function likertOptions(field: Question): string[] {
  if (field.options?.length) return field.options.map((o) => o.label);
  return (field.config as { labels?: string[] } | undefined)?.labels ?? [];
}

function Scale({ count, low, high }: { count: number; low?: string; high?: string }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex gap-1">
        {Array.from({ length: count }, (_, i) => (
          <Fill key={i} className="flex-1 h-10 rounded-md border" />
        ))}
      </div>
      {(low || high) && (
        <div className="flex justify-between text-xs">
          <Masked>{low ?? ""}</Masked>
          <Masked>{high ?? ""}</Masked>
        </div>
      )}
    </div>
  );
}

/** The control part of an input field, under its label and help text. */
export function ControlShape({
  field,
  layout,
  keys,
  t,
}: {
  field: Question;
  layout: string;
  keys: ChoiceKeys;
  t: Text;
}) {
  const config = field.config as Config;
  switch (field.type) {
    case "long_text":
      return <Fill className="min-h-16 w-full rounded-md border" />;
    case "legal_name":
      return (
        <div className="flex gap-3">
          {[
            ["flex-1", t("name.first")],
            ...(config?.showMiddleName !== false ? [["flex-1", t("name.middle")]] : []),
            ["flex-1", t("name.last")],
            ...(config?.showSuffix === true ? [["w-24", t("name.suffix")]] : []),
          ].map(([width, label]) => (
            <div key={label} className={cn("flex flex-col gap-1.5", width)}>
              <span className="flex text-xs font-medium">
                <Masked>{label}</Masked>
              </span>
              <Fill className={INPUT} />
            </div>
          ))}
        </div>
      );
    case "slider":
      return (
        <div className="flex flex-col gap-2 pt-1">
          <Fill className="h-1.5 w-full rounded-full" />
          <div className="flex justify-between text-xs">
            <Masked>{str(config?.minLabel) ?? String(num(config?.min, 0))}</Masked>
            {config?.showValue !== false && <Masked>{String(num(config?.min, 0))}</Masked>}
            <Masked>{str(config?.maxLabel) ?? String(num(config?.max, 100))}</Masked>
          </div>
        </div>
      );
    case "nps":
      return <Scale count={11} low={str(config?.lowLabel) ?? t("nps.low")} high={str(config?.highLabel) ?? t("nps.high")} />;
    case "opinion_scale":
      return (
        <Scale
          count={Math.max(1, num(config?.max, 5) - num(config?.min, 1) + 1)}
          low={str(config?.minLabel)}
          high={str(config?.maxLabel)}
        />
      );
    case "likert":
      return (
        <div className="flex flex-wrap gap-2">
          {likertOptions(field).map((label) => (
            <Outline key={label} className="flex items-center gap-2 px-4 py-2 rounded-md border text-sm font-medium">
              <Outline className="size-4 shrink-0 rounded-full border" />
              <Masked>{label}</Masked>
            </Outline>
          ))}
        </div>
      );
    case "boolean": {
      const label = (value: boolean) =>
        field.options?.find((o) => o.value === value)?.label ??
        (value ? (str(config?.trueLabel) ?? t("choice.yes")) : (str(config?.falseLabel) ?? t("choice.no")));
      return (
        <div className="flex gap-2">
          {[true, false].map((value) => (
            <Outline
              key={String(value)}
              className="flex flex-1 h-10 items-center justify-center rounded-md border text-sm font-medium"
            >
              <Masked>{label(value)}</Masked>
            </Outline>
          ))}
        </div>
      );
    }
    case "single_select":
      return <Choices field={field} layout={layout} keys={keys} multi={false} />;
    case "multi_select":
      return <Choices field={field} layout={layout} keys={keys} multi />;
    case "scoring":
      return (
        <div className="flex flex-col gap-2">
          {((config?.options as { value: string; label: string; score?: number }[] | undefined) ?? field.options ?? []).map(
            (option) => (
              <Outline key={String(option.value)} className="flex items-center gap-3 rounded-lg border px-4 py-3 text-sm">
                <Outline className="size-4 shrink-0 rounded-full border" />
                <Masked className="text-sm font-medium flex-1">{option.label}</Masked>
                {config?.showScore === true && (
                  <Outline className="inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium">
                    <Masked>{`${"score" in option ? String(option.score) : "0"} pts`}</Masked>
                  </Outline>
                )}
              </Outline>
            ),
          )}
        </div>
      );
    case "ranking":
      return (
        <ol className="flex flex-col gap-1.5 list-none p-0 m-0">
          {(field.options ?? []).map((option, index) => (
            <li key={String(option.value)}>
              <Outline className="flex items-center gap-3 rounded-lg border px-3.5 py-2">
                <span className="text-muted-foreground">&#x2630;</span>
                <Masked className="text-xs font-semibold w-5">{index + 1}.</Masked>
                <Masked className="flex-1 text-sm font-medium">{option.label}</Masked>
                <div className="flex flex-col gap-0.5">
                  <Fill className="h-5 w-5 rounded-md" />
                  <Fill className="h-5 w-5 rounded-md" />
                </div>
              </Outline>
            </li>
          ))}
        </ol>
      );
    case "calculated":
      return (
        <div className="rounded-md px-4 py-2">
          <Masked className="text-lg font-semibold">
            {str(config?.prefix) ?? ""}0{str(config?.suffix) ?? ""}
          </Masked>
        </div>
      );
    case "file_upload":
      return (
        <Outline className="relative flex flex-col items-center gap-2 rounded-lg border-2 border-dashed p-6">
          <Fill className="inline-flex h-8 items-center rounded-md border px-3 text-sm font-medium">
            {num(config?.maxFiles, 1) > 1 ? t("file.chooseMany") : t("file.choose")}
          </Fill>
          <p className="text-xs">
            <Masked>{t("file.dropHint")}</Masked>
          </p>
        </Outline>
      );
    case "image_capture":
      return (
        <div className="flex flex-col gap-3">
          <Fill className={INPUT} />
        </div>
      );
    case "signature": {
      const width = num(config?.width, 400);
      const height = num(config?.height, 200);
      return (
        <div className="flex flex-col gap-2">
          <Fill className="w-full rounded-md border" style={{ aspectRatio: `${width} / ${height}` }} />
          <Fill className="self-end inline-flex h-6 items-center rounded-md px-2 text-xs">{t("signature.clear")}</Fill>
        </div>
      );
    }
    case "address":
      return <AddressShape config={config} t={t} />;
    case "payment":
      return (
        <Outline className="flex flex-col gap-3 rounded-xl border py-4">
          <div className="flex items-center px-4">
            <Masked className="text-sm font-medium">{t("payment.title")}</Masked>
          </div>
          <div className="flex flex-col gap-2 px-4">
            <p className="text-xs">
              <Masked>
                Payment processing requires @squaredr/fieldcraft-pro or a custom field component override
                registered via the field registry.
              </Masked>
            </p>
          </div>
        </Outline>
      );
    case "matrix": {
      const rows = (config?.rows as { value: string; label: string }[] | undefined) ?? [];
      const columns = (config?.columns as { value: string; label: string }[] | undefined) ?? [];
      return (
        <Outline className="overflow-x-auto rounded-md border">
          <div className="relative w-full overflow-x-auto">
          <table className="w-full caption-bottom text-sm">
            <thead>
              <tr className="border-b">
                <th className="h-10 px-2 w-1/3" />
                {columns.map((c) => (
                  <th key={c.value} className="h-10 px-2 text-center font-medium whitespace-nowrap">
                    <Masked>{c.label}</Masked>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.value} className="border-b last:border-0">
                  <td className="p-2 font-medium whitespace-nowrap">
                    <Masked>{r.label}</Masked>
                  </td>
                  {columns.map((c) => (
                    <td key={c.value} className="p-2 text-center">
                      <Outline className="inline-block h-4 w-4 rounded-full border" />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </Outline>
      );
    }
    case "repeater":
      return (
        <div className="flex flex-col gap-3">
          <Fill className="self-start inline-flex h-8 items-center rounded-md border px-3 text-sm font-medium">
            {str(config?.addLabel) ?? t("repeater.add")}
          </Fill>
        </div>
      );
    case "appointment": {
      const slots = (config?.slots as { date: string; times?: string[] }[] | undefined) ?? [];
      const times = slots[0]?.times ?? [];
      const badges = [config?.duration ? `${String(config.duration)} min` : null, str(config?.timezone) ?? null].filter(
        (b): b is string => b !== null,
      );
      return (
        <div className="flex flex-col gap-3">
          {badges.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              {badges.map((b) => (
                <Outline key={b} className="inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs">
                  <Masked>{b}</Masked>
                </Outline>
              ))}
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            {slots.map((slot) => (
              <Fill key={slot.date} className="inline-flex h-8 items-center rounded-md border px-3 text-xs font-medium">
                {slot.date}
              </Fill>
            ))}
          </div>
          {times.length > 0 && (
            <div className="flex flex-col gap-1.5 pt-1">
              <span className="text-xs font-medium">
                <Masked>{t("appointment.timesTitle")}</Masked>
              </span>
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                {times.map((time) => (
                  <Fill key={time} className="inline-flex h-8 items-center justify-center rounded-md border text-xs">
                    {time}
                  </Fill>
                ))}
              </div>
            </div>
          )}
        </div>
      );
    }
    default:
      return <Fill className={INPUT} />;
  }
}

/** A display field, whole: it has no label line of its own. */
export function DisplayShape({ field, t, atEnd }: { field: Question; t: Text; atEnd?: boolean }) {
  const config = field.config as Config;
  switch (field.type) {
    case "section_header": {
      const level = str(config?.level) ?? "h2";
      const size = level === "h2" ? "text-xl" : level === "h3" ? "text-lg" : "text-base";
      return (
        <div className="fc-section-header">
          <div className={cn(size, "font-semibold")}>
            <Masked>{field.label}</Masked>
          </div>
          {field.helpText && (
            <p className="fc-section-header__description text-sm mt-1">
              <Masked>{field.helpText}</Masked>
            </p>
          )}
          {config?.showDivider !== false && <hr className="fc-section-header__divider border-border mt-3" />}
        </div>
      );
    }
    case "info_block":
      return (
        <Outline className="relative grid w-full grid-cols-[0_1fr] items-start gap-y-0.5 rounded-lg border px-4 py-3 text-sm">
          {field.label && (
            <div className="col-start-2 line-clamp-1 min-h-4 font-medium tracking-tight">
              <Masked>{field.label}</Masked>
            </div>
          )}
          <div className="col-start-2 grid justify-items-start gap-1 text-sm">
            <span>
              <Masked>{str(config?.content) ?? field.helpText ?? ""}</Masked>
            </span>
          </div>
        </Outline>
      );
    case "rich-text":
      return (
        <div
          className={str(config?.containerClassName)}
          style={{ padding: "1rem 0", lineHeight: "1.6", ...((config?.containerStyle as CSSProperties) ?? {}) }}
        >
          {(str(config?.content) ?? "")
            .replace(/<br\s*\/?>/g, "\n")
            .replace(/<[^>]+>|[#*_`>[\]()]/g, "")
            .split(/\n+/)
            .filter((line) => line.trim())
            .map((line, i) => (
              <div key={i}>
                <Masked>{line}</Masked>
              </div>
            ))}
        </div>
      );
    case "divider":
      return (
        <div style={{ paddingBlock: `${num(config?.spacing, 16)}px` }}>
          <hr className="w-full border-0 border-t border-border" />
        </div>
      );
    case "spacer":
      return <div style={{ height: `${num(config?.height, 32)}px` }} />;
    case "page_break":
      return (
        <div className="fc-page-break">
          <div className="fc-page-break__line flex items-center gap-3 my-4">
            <hr className="fc-page-break__rule flex-1 border-border" />
            {field.label && (
              <span className="fc-page-break__label text-xs uppercase tracking-wider font-medium">
                <Masked>{field.label}</Masked>
              </span>
            )}
            <hr className="fc-page-break__rule flex-1 border-border" />
          </div>
        </div>
      );
    case "video":
      return (
        <div className="fc-video" style={config?.width ? { maxWidth: String(config.width) } : undefined}>
          {/youtu\.?be|vimeo/.test(str(config?.url) ?? str(config?.src) ?? "") ? (
            <Fill className="fc-video__aspect" />
          ) : (
            <Fill className="fc-video__native" style={{ height: "150px" }} />
          )}
        </div>
      );
    case "image":
      const align = str(config?.alignment) ?? "center";
      return (
        <figure className={cn("fc-image", `fc-image--${align}`)}>
          <div style={{ maxWidth: str(config?.width) ?? "100%" }}>
            {config?.height !== undefined && (
              <Fill
                className="fc-image__img"
                style={{ width: str(config?.width) ?? "100%", height: String(config.height) }}
              />
            )}
            {str(config?.caption) && (
              <figcaption className={cn("fc-image__caption", `text-${align}`)}>
                <Masked>{str(config?.caption)}</Masked>
              </figcaption>
            )}
          </div>
        </figure>
      );
    case "welcome-screen":
    case "thank-you-screen": {
      const welcome = field.type === "welcome-screen";
      const alignment = str(config?.alignment) ?? "center";
      return (
        <div className={cn("fc-screen", `fc-screen--${welcome ? alignment : "center"}`)}>
          <h2 className="fc-screen__heading">
            <Masked>{str(config?.heading) ?? field.label}</Masked>
          </h2>
          {str(config?.description) && (
            <p className="fc-screen__description">
              <Masked>{str(config?.description)}</Masked>
            </p>
          )}
          {welcome ? (
            atEnd !== true && <Fill className="inline-flex h-10 items-center rounded-md px-8 text-base font-semibold">
              {str(config?.buttonText) ?? t("welcome.start")}
            </Fill>
          ) : (
            config?.showSummary === true && (
              <div className="fc-screen__summary">
                <p>
                  <Masked>{t("status.recorded")}</Masked>
                </p>
              </div>
            )
          )}
        </div>
      );
    }
    default:
      return null;
  }
}

/** The address field's shape: the same layout and labels, for the country it starts on. */
function AddressShape({ config, t }: { config: Record<string, unknown> | undefined; t: Text }) {
  const { addressFormats } = useReferenceData();
  const country = (config?.defaultCountry as string | undefined)?.toUpperCase();
  const format = country ? addressFormats?.[country] : undefined;
  const { has, row } = addressLayout(config?.fields as AddressPart[] | undefined, format);
  const cell = (part: AddressPart) => (
    <div key={part} className="flex min-w-0 flex-col gap-1.5">
      <Masked className="self-start text-xs leading-none font-medium">{t(addressLabelKey(part, format))}</Masked>
      <Fill className={INPUT} />
    </div>
  );
  return (
    <div className="flex flex-col gap-3">
      {has("street") && cell("street")}
      {has("street2") && cell("street2")}
      {row.length > 0 && <div className={ADDRESS_ROW_CLASS}>{row.map(cell)}</div>}
    </div>
  );
}
