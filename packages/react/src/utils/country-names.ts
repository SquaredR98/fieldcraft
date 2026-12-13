import { COUNTRY_CODES } from "./country-codes";
import type { CountryData } from "../data/ReferenceDataContext";

/**
 * Every country named by the browser in `locale`, sorted by name; no dial
 * codes (the browser has none). A code the browser cannot name shows as itself.
 */
export function browserCountries(locale: string): { code: string; name: string }[] {
  let names: Intl.DisplayNames | undefined;
  try {
    names = new Intl.DisplayNames([locale, "en"], { type: "region" });
  } catch {
    names = undefined;
  }
  const collator = new Intl.Collator(locale);
  return COUNTRY_CODES.map((code) => ({ code, name: names?.of(code) ?? code })).sort((a, b) =>
    collator.compare(a.name, b.name),
  );
}

/** The pack's countries when passed in, else the browser's. */
export function countriesFor(
  pack: readonly CountryData[] | undefined,
  locale: string,
): readonly { code: string; name: string }[] {
  return pack ?? browserCountries(locale);
}
