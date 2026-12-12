import { useMemo, useState } from "react";
import { COUNTRIES, type PhoneConfig } from "@squaredr/fieldcraft";
import type { FieldProps } from "../../registry/field-registry";
import { FieldWrapper, fieldAria } from "./FieldWrapper";
import { Input } from "../ui/input";
import { GROUPED_INPUT, InputGroup } from "../ui/input-group";
import { Combobox, type ComboboxItem } from "../ui/combobox";
import { codeToFlag } from "../../utils/prefixed-value";
import { useText } from "../../messages/MessagesContext";
import { fieldMessages } from "../../messages/field-messages";

// One phone field (owner, 2026-12-12): the country's flag and dial code sit
// inside the field. `country` sets where it starts, `lockCountry` fixes it;
// otherwise the prefix opens a searchable list of countries. The value is
// one string with the dial code: "+44 7700 900123". `phone_international`
// is an alias of this field.

type Country = (typeof COUNTRIES)[number];

/** Longest dial codes first, so "+1-684 …" is not read as "+1". */
const BY_DIAL = [...COUNTRIES].sort((a, b) => b.phone.length - a.phone.length);
const byCode = (code?: string) => COUNTRIES.find((c) => c.code === code?.toUpperCase());

/** 1.x phone_international stored { countryCode, number }; read it as a string. */
function asText(value: unknown): string {
  if (value && typeof value === "object") {
    const old = value as { countryCode?: string; number?: string };
    const dial = byCode(old.countryCode)?.phone;
    return old.number ? (dial ? `${dial} ${old.number}` : old.number) : "";
  }
  return typeof value === "string" ? value : "";
}

/** The country a stored number starts with, and the rest. */
function split(stored: string): { country?: Country; rest: string } {
  const country = BY_DIAL.find((c) => stored === c.phone || stored.startsWith(`${c.phone} `));
  return country
    ? { country, rest: stored.slice(country.phone.length).trimStart() }
    : { rest: stored };
}

function join(country: Country | undefined, rest: string): string {
  if (rest.trim() === "") return "";
  if (!country || rest.trimStart().startsWith("+")) return rest;
  return `${country.phone} ${rest}`;
}

type PhoneSettings = PhoneConfig & { defaultCountry?: string };

export function PhoneField({
  field,
  value,
  error,
  touched,
  disabled,
  readonly,
  onChange,
  onBlur,
  onFocus,
}: FieldProps) {
  const t = useText(fieldMessages);

  const config = field.config as PhoneSettings | undefined;
  const hasError = !!(touched && error?.length);
  const aria = fieldAria(field, hasError);
  const stored = asText(value);
  const parsed = split(stored);
  // The alias's defaultCountry means the same as country.
  const start = byCode(config?.country ?? config?.defaultCountry);
  const [picked, setPicked] = useState<Country | undefined>(undefined);
  const country = parsed.country ?? picked ?? start;
  const locked = !!config?.lockCountry && !!start;

  const items = useMemo<ComboboxItem[]>(() => {
    const priority = (config?.priorityCountries ?? []).map((c) => c.toUpperCase());
    const first = COUNTRIES.filter((c) => priority.includes(c.code));
    const rest = COUNTRIES.filter((c) => !priority.includes(c.code));
    return [...first, ...rest].map((c) => ({
      value: c.code,
      label: `${c.name} (${c.phone})`,
      leading: <span aria-hidden="true">{codeToFlag(c.code)}</span>,
    }));
  }, [config?.priorityCountries]);

  const prefixId = `${field.id}-prefix`;
  const dialOf = (c?: Country) => (
    <>
      {c && <span aria-hidden="true">{codeToFlag(c.code)}</span>}
      {c ? c.phone : "+"}
    </>
  );

  const prefix = locked ? (
    dialOf(country)
  ) : (
    <Combobox
      id={`${field.id}-country`}
      aria-label={t("phone.countryCode")}
      items={items}
      value={country?.code}
      onChange={(code) => {
        const next = byCode(code);
        setPicked(next);
        onChange(join(next, parsed.rest));
      }}
      placeholder="+"
      searchLabel={t("country.search")}
      emptyText={t("country.empty")}
      separatorBefore={config?.priorityCountries?.length}
      disabled={disabled || readonly}
      renderSelected={() => dialOf(country)}
      triggerClassName="flex h-full items-center gap-1.5 text-sm outline-none focus-visible:underline disabled:cursor-not-allowed"
    />
  );

  return (
    <FieldWrapper field={field} error={error} touched={touched}>
      <InputGroup prefix={prefix} prefixId={prefixId}>
        <Input
          {...aria}
          aria-describedby={[prefixId, aria["aria-describedby"]].filter(Boolean).join(" ")}
          type="tel"
          autoComplete="tel"
          value={parsed.country ? parsed.rest : stored}
          placeholder={field.placeholder}
          disabled={disabled}
          readOnly={readonly}
          onChange={(e) => onChange(join(country, e.target.value))}
          onBlur={onBlur}
          onFocus={onFocus}
          className={GROUPED_INPUT}
        />
      </InputGroup>
    </FieldWrapper>
  );
}
