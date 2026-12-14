import { useEffect, useMemo, useRef, useState } from "react";
import type { AddressConfig } from "@squaredr/fieldcraft";
import type { FieldProps } from "../../registry/field-registry";
import { FieldWrapper, groupAria } from "./FieldWrapper";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Combobox, type ComboboxItem } from "../ui/combobox";
import { useText } from "../../messages/MessagesContext";
import { fieldMessages } from "../../messages/field-messages";
import {
  useAddressLookup,
  useFormLocale,
  useReferenceData,
  type AddressFormatData,
} from "../../data/ReferenceDataContext";
import { countriesFor } from "../../utils/country-names";
import { codeToFlag } from "../../utils/prefixed-value";
import { ADDRESS_ROW_CLASS, addressLabelKey, addressLayout, type AddressPart } from "../../utils/address-layout";
import { fieldDomId } from "../../hooks/useDomId";

// Owner, 2026-12-13: street lines, then one row of postcode, city, state and
// country (4 across, 2 on tablets, 1 on phones). With the address formats
// passed in (`data={{ addressFormats }}`), the parts take the country's names,
// regions and postcode format, and a complete postcode picks the state; an
// `addressLookup` fills the city. The country is stored as its code.

type AddressValue = {
  street?: string;
  street2?: string;
  city?: string;
  state?: string;
  zip?: string;
  country?: string;
};
type Part = AddressPart;

/** The region a complete postcode belongs to, from the country's data. */
function regionOf(format: AddressFormatData | undefined, postcode: string): string | undefined {
  return format?.regions?.find((r) => r.zip && new RegExp(`^(?:${r.zip})`, "i").test(postcode))?.code;
}

export function AddressField({ field, value, error, touched, disabled, readonly, onChange, onBlur, onFocus }: FieldProps) {
  const t = useText(fieldMessages);
  const { countries: pack, addressFormats } = useReferenceData();
  const locale = useFormLocale();
  const lookup = useAddressLookup();
  const [zipLeft, setZipLeft] = useState(false);

  const hasError = !!(touched && error?.length);
  const config = field.config as AddressConfig | undefined;
  const addr = (value as AddressValue) ?? {};
  const country = addr.country ?? config?.defaultCountry;
  const format = country ? addressFormats?.[country.toUpperCase()] : undefined;
  const { has, row } = addressLayout(config?.fields, format);

  const countryItems = useMemo<ComboboxItem[]>(
    () =>
      countriesFor(pack, locale).map((c) => ({
        value: c.code,
        label: c.name,
        leading: <span aria-hidden="true">{codeToFlag(c.code)}</span>,
      })),
    [pack, locale],
  );
  // Region names in the form's language when it is the country's, else in Latin script.
  const native = !!format?.language && locale.split("-")[0] === format.language.split("-")[0];
  const regionItems = useMemo<ComboboxItem[] | undefined>(
    () => format?.regions?.map((r) => ({ value: r.code, label: native ? r.name : (r.latin ?? r.name) })),
    [format, native],
  );

  // The country on screen is part of the answer, even when it came from defaultCountry.
  const update = (part: Part, val: string) =>
    onChange({ ...(country && !addr.country ? { country: country.toUpperCase() } : {}), ...addr, [part]: val });
  const pickCountry = (code: string) => {
    const next = addressFormats?.[code];
    const keepState = !next?.regions || next.regions.some((r) => r.code === addr.state);
    const { state, ...rest } = addr;
    onChange({ ...rest, country: code, ...(keepState && state !== undefined ? { state } : {}) });
    onBlur();
  };

  const zipPattern = format?.postalCodePattern;
  const zipValid = (zip: string) => !!zipPattern && new RegExp(`^(?:${zipPattern})$`, "i").test(zip.trim());
  const zipBad = zipLeft && !!addr.zip && !!zipPattern && !zipValid(addr.zip);

  // Answers from the lookup land on the latest value, and only the last request counts.
  const latest = useRef(addr);
  useEffect(() => {
    latest.current = addr;
  });
  const request = useRef(0);
  const autoCity = useRef<string | undefined>(undefined);

  const typeZip = (zip: string) => {
    const base = { ...(country && !addr.country ? { country: country.toUpperCase() } : {}), ...addr, zip };
    if (!zipValid(zip)) {
      onChange(base);
      return;
    }
    const region = has("state") ? regionOf(format, zip.trim()) : undefined;
    const next = region ? { ...base, state: region } : base;
    onChange(next);
    latest.current = next;
    if (!lookup || !country) return;
    const mine = ++request.current;
    void lookup({ country: country.toUpperCase(), postcode: zip.trim() }).then(
      (found) => {
        if (mine !== request.current || !found) return;
        const now = latest.current;
        const patch: Partial<AddressValue> = {};
        // Fill the city unless the respondent typed their own.
        if (found.city && (!now.city || now.city === autoCity.current)) {
          patch.city = found.city;
          autoCity.current = found.city;
        }
        if (found.state && !region && (!format?.regions || format.regions.some((r) => r.code === found.state))) {
          patch.state = found.state;
        }
        if (Object.keys(patch).length > 0) onChange({ ...now, ...patch });
      },
      () => {},
    );
  };

  const id = (part: Part) => `${fieldDomId(field)}-${part}`;
  const label = (part: Part) => t(addressLabelKey(part, format));

  const control = (part: Part) => {
    if (part === "country") {
      return (
        <Combobox
          id={id(part)}
          items={countryItems}
          value={country?.toUpperCase()}
          onChange={pickCountry}
          placeholder={t("country.placeholder")}
          searchLabel={t("country.search")}
          emptyText={t("country.empty")}
          disabled={disabled || readonly}
          onFocus={onFocus}
        />
      );
    }
    if (part === "state" && regionItems) {
      return (
        <Combobox
          id={id(part)}
          items={regionItems}
          value={addr.state}
          onChange={(code) => {
            update("state", code);
            onBlur();
          }}
          placeholder={label(part)}
          searchLabel={t("address.regionSearch")}
          emptyText={t("address.regionEmpty")}
          disabled={disabled || readonly}
          onFocus={onFocus}
        />
      );
    }
    const zip = part === "zip";
    return (
      <Input
        id={id(part)}
        type="text"
        placeholder={zip ? format?.postalCodeExample : undefined}
        value={addr[part] ?? ""}
        disabled={disabled}
        readOnly={readonly}
        onChange={(e) => (zip ? typeZip(e.target.value) : update(part, e.target.value))}
        onBlur={() => {
          if (zip) setZipLeft(true);
          onBlur();
        }}
        onFocus={onFocus}
        autoComplete={AUTOCOMPLETE[part]}
        aria-invalid={zip && zipBad ? true : undefined}
        aria-describedby={zip && zipBad ? `${id(part)}-format` : undefined}
      />
    );
  };

  const cell = (part: Part) => (
    <div key={part} className="flex min-w-0 flex-col gap-1.5">
      <Label htmlFor={id(part)} className="text-xs">
        {label(part)}
      </Label>
      {control(part)}
      {part === "zip" && zipBad && (
        <p id={`${id(part)}-format`} className="text-xs text-destructive">
          {t("address.postalInvalid", { label: label("zip"), example: format?.postalCodeExample ?? "" })}
        </p>
      )}
    </div>
  );

  return (
    <FieldWrapper field={field} error={error} touched={touched} composite>
      <div className="flex flex-col gap-3" role="group" {...groupAria(field, hasError)}>
        {has("street") && cell("street")}
        {has("street2") && cell("street2")}
        {row.length > 0 && (
          <div
            data-slot="address-row"
            className={ADDRESS_ROW_CLASS}
          >
            {row.map(cell)}
          </div>
        )}
      </div>
    </FieldWrapper>
  );
}
const AUTOCOMPLETE: Record<Part, string> = {
  street: "address-line1",
  street2: "address-line2",
  city: "address-level2",
  state: "address-level1",
  zip: "postal-code",
  country: "country",
};
