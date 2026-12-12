/*
 * Scroll a heading to just below the floating header.
 *
 * `scrollIntoView` aligns to y=0, which is behind the bar — the same
 * reason section[id] carries scroll-margin-top in the nav stylesheet.
 */
export function scrollToHeading(id: string) {
  const el = document.getElementById(id);
  if (!el) return;

  const navSpace = Number.parseFloat(
    getComputedStyle(document.documentElement).getPropertyValue(
      '--fc-nav-space'
    )
  );
  /* The token is in rem; fall back to 84px if it is missing or NaN. */
  const offset = Number.isNaN(navSpace)
    ? 84
    : navSpace * Number.parseFloat(getComputedStyle(document.documentElement).fontSize);

  const top = el.getBoundingClientRect().top + window.scrollY - offset - 16;
  window.scrollTo({ top, behavior: 'smooth' });
}
