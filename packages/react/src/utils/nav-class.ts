/** Pinned to the bottom always (`true`), on phones only (`"phone"`), or not. */
export type StickyNav = boolean | "phone";

/** The class that pins a button row, for the layout's `navigation`. */
export function navClass(sticky: StickyNav | undefined): string | undefined {
  return sticky === "phone" ? "fc-nav--sticky-phone" : sticky ? "fc-nav--sticky" : undefined;
}
