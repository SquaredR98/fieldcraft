// Fields whose prefix is stored with the value (owner, 2026-12-12): the input
// shows what follows the prefix; the stored value is prefix + input.

/** A flag emoji from a two-letter country code (regional indicator symbols). */
export function codeToFlag(code: string): string {
  return String.fromCodePoint(
    ...[...code.toUpperCase()].map((c) => 0x1f1e6 - 65 + c.charCodeAt(0)),
  );
}

const SCHEME = /^[a-z][a-z0-9+.-]*:\/\//i;

/** What a URL field shows: the scheme in the prefix, the rest in the input. */
export function splitUrl(stored: string, prefix: string): { prefix: string; text: string } {
  const scheme = SCHEME.exec(stored)?.[0];
  return scheme ? { prefix: scheme, text: stored.slice(scheme.length) } : { prefix, text: stored };
}

/** What a URL field stores: typed text with the prefix, unless it brings its own scheme. */
export function joinUrl(typed: string, prefix: string): string {
  if (typed === "") return "";
  return SCHEME.test(typed) ? typed : prefix + typed;
}

/** What a phone field shows in its input: the number without the dial code. */
export function splitPhone(stored: string, dial: string): string {
  return stored.startsWith(`${dial} `) ? stored.slice(dial.length + 1) : stored;
}

/** What a phone field stores: the dial code and the number, unless it brings its own `+` code. */
export function joinPhone(typed: string, dial: string): string {
  if (typed.trim() === "") return "";
  return typed.trimStart().startsWith("+") ? typed : `${dial} ${typed}`;
}
