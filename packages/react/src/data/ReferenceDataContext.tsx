import { createContext, useContext, useMemo, type ReactNode } from "react";

/** One country, as `@squaredr/fieldcraft/data`'s `COUNTRIES` lists it. */
export type CountryData = { code: string; name: string; phone: string };

/**
 * Reference lists passed to the renderer (`data`). Fields that need a list
 * work without it, from what the browser knows; with it they get more (the
 * phone field's country picker and dial codes, the pack's country names).
 */
export type ReferenceData = {
  countries?: readonly CountryData[];
};

type Value = { data: ReferenceData; locale: string };

const ReferenceDataContext = createContext<Value>({ data: {}, locale: "en" });

export function ReferenceDataProvider({
  data,
  locale,
  children,
}: {
  data?: ReferenceData;
  locale?: string;
  children: ReactNode;
}) {
  const value = useMemo(() => ({ data: data ?? {}, locale: locale ?? "en" }), [data, locale]);
  return (
    <ReferenceDataContext.Provider value={value}>
      {children}
    </ReferenceDataContext.Provider>
  );
}

/** The reference data passed to the renderer, for your own fields. */
export function useReferenceData(): ReferenceData {
  return useContext(ReferenceDataContext).data;
}

/** The form's locale (`settings.locale`, else "en"), for names the browser gives. */
export function useFormLocale(): string {
  return useContext(ReferenceDataContext).locale;
}
