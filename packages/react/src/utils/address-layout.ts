import type { AddressFormatData } from "../data/ReferenceDataContext";
import { fieldMessages } from "../messages/field-messages";

// The address field's layout, shared with its skeleton so the two cannot
// drift (owner, 2026-12-13): street lines, then one row of postcode, city,
// state and country.

export type AddressPart = "street" | "street2" | "city" | "state" | "zip" | "country";

const ALL: AddressPart[] = ["street", "street2", "city", "state", "zip", "country"];
const ROW: AddressPart[] = ["zip", "city", "state", "country"];

/** The row's class (formengine.css): one row on desktop, 2 columns on tablets, 1 on phones. */
export const ADDRESS_ROW_CLASS = "fc-address-row";

/** Which parts show: the schema's `fields`, less those the country does not use. */
export function addressLayout(fields: AddressPart[] | undefined, format: AddressFormatData | undefined) {
  const shown = new Set(fields ?? ALL);
  const has = (part: AddressPart) =>
    shown.has(part) &&
    (!format ||
      part === "country" ||
      part === "street2" ||
      format.rows.some((row) => row.includes(part as "street" | "city" | "state" | "zip")));
  return { has, row: ROW.filter(has) };
}

type FieldMessageKey = keyof typeof fieldMessages;

/** The message key for a part's name in this country. */
export function addressLabelKey(part: AddressPart, format: AddressFormatData | undefined): FieldMessageKey {
  const kind = part === "state" || part === "city" || part === "zip" ? format?.labels[part] : undefined;
  const key = `address.label.${kind}`;
  if (kind && key in fieldMessages) return key as FieldMessageKey;
  return (
    {
      street: "address.street",
      street2: "address.line2",
      city: "address.city",
      state: "address.state",
      zip: "address.postal",
      country: "address.country",
    } as const
  )[part];
}
