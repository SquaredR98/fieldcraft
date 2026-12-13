import { createContext, useContext, useMemo, type ReactNode } from "react";

/** One country, as `@squaredr/fieldcraft/data`'s `COUNTRIES` lists it. */
export type CountryData = { code: string; name: string; phone: string };

/** How one country writes an address, as `@squaredr/fieldcraft/data`'s `ADDRESS_FORMATS` has it. */
export type AddressFormatData = {
  language?: string;
  rows: ("street" | "city" | "state" | "zip")[][];
  required: ("street" | "city" | "state" | "zip")[];
  labels: Partial<Record<"state" | "city" | "zip", string>>;
  postalCodePattern?: string;
  postalCodeExample?: string;
  regions?: { code: string; name: string; latin?: string; zip?: string }[];
};

/**
 * Reference lists passed to the renderer (`data`). Fields that need a list
 * work without it, from what the browser knows; with it they get more (the
 * phone field's country picker and dial codes, the pack's country names).
 */
export type ReferenceData = {
  countries?: readonly CountryData[];
  /** By country code: the address field follows the country's parts, names, regions and postcode format. */
  addressFormats?: Readonly<Record<string, AddressFormatData>>;
};

/**
 * Your address service, asked when a complete postcode is entered: return
 * what it knows (`city`, `state`) or null. FieldCraft never calls a service
 * itself; without this, the city is typed.
 */
export type AddressLookup = (query: {
  country: string;
  postcode: string;
}) => Promise<{ city?: string; state?: string } | null | undefined>;

type Value = { data: ReferenceData; locale: string; addressLookup?: AddressLookup };

const ReferenceDataContext = createContext<Value>({ data: {}, locale: "en" });

export function ReferenceDataProvider({
  data,
  locale,
  addressLookup,
  children,
}: {
  data?: ReferenceData;
  locale?: string;
  addressLookup?: AddressLookup;
  children: ReactNode;
}) {
  const value = useMemo(
    () => ({ data: data ?? {}, locale: locale ?? "en", addressLookup }),
    [data, locale, addressLookup],
  );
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

/** The address service passed to the renderer, if any. */
export function useAddressLookup(): AddressLookup | undefined {
  return useContext(ReferenceDataContext).addressLookup;
}

/** The form's locale (`settings.locale`, else "en"), for names the browser gives. */
export function useFormLocale(): string {
  return useContext(ReferenceDataContext).locale;
}
