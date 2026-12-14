import { useMemo } from "react";
import type { CountrySelectConfig } from "@squaredr/fieldcraft";
import type { FieldProps } from "../../registry/field-registry";
import { FieldWrapper, fieldAria } from "./FieldWrapper";
import { Combobox, type ComboboxItem } from "../ui/combobox";
import { useFormLocale, useReferenceData } from "../../data/ReferenceDataContext";
import { countriesFor } from "../../utils/country-names";
import { codeToFlag } from "../../utils/prefixed-value";
import { useText } from "../../messages/MessagesContext";
import { fieldMessages } from "../../messages/field-messages";


export function CountrySelectField({ field, value, error, touched, disabled, readonly, onChange, onBlur, onFocus }: FieldProps) {
  const t = useText(fieldMessages);

  const config = field.config as CountrySelectConfig | undefined;
  const hasError = !!(touched && error?.length);
  const options = field.options;
  const aria = fieldAria(field, hasError);
  const showFlags = config?.showFlags !== false;
  const pack = useReferenceData().countries;
  const locale = useFormLocale();

  const countries = useMemo(() => {
    let list = options
      ? options.map((o) => ({ code: String(o.value), name: o.label }))
      : countriesFor(pack, locale);

    // Exclude countries
    const exclude = config?.excludeCountries;
    if (exclude && exclude.length > 0) {
      const excludeSet = new Set(exclude.map((c) => c.toUpperCase()));
      list = list.filter((c) => !excludeSet.has(c.code.toUpperCase()));
    }

    // Priority countries
    const priority = config?.priorityCountries;
    if (priority && priority.length > 0) {
      const prioritySet = new Set(priority.map((c) => c.toUpperCase()));
      const priorityItems = list.filter((c) => prioritySet.has(c.code.toUpperCase()));
      const rest = list.filter((c) => !prioritySet.has(c.code.toUpperCase()));
      return { items: [...priorityItems, ...rest], separatorIndex: priorityItems.length };
    }

    return { items: list, separatorIndex: -1 };
  }, [options, pack, locale, config?.excludeCountries, config?.priorityCountries]);

  const items: ComboboxItem[] = countries.items.map((c) => ({
    value: c.code,
    label: c.name,
    // The name is read out already; the flag is decoration.
    leading: showFlags ? <span aria-hidden="true">{codeToFlag(c.code)}</span> : undefined,
  }));

  return (
    <FieldWrapper field={field} error={error} touched={touched}>
      <Combobox
        id={aria.id}
        items={items}
        value={(value as string) || undefined}
        onChange={(code) => {
          onChange(code);
          onBlur();
        }}
        placeholder={field.placeholder ?? t("country.placeholder")}
        searchLabel={t("country.search")}
        emptyText={t("country.empty")}
        separatorBefore={countries.separatorIndex}
        disabled={disabled || readonly}
        onFocus={onFocus}
        aria-describedby={aria["aria-describedby"]}
        aria-invalid={aria["aria-invalid"]}
        aria-required={aria["aria-required"]}
      />
    </FieldWrapper>
  );
}
