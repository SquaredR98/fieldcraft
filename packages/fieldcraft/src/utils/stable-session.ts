import { generateSessionToken } from "./session-token";

// One session id per form in this browser, so a reload finds its draft
// (owner, 2026-12-13). Forgotten after a successful submit.

const keyFor = (schemaId: string) => `fc_session__${schemaId}`;

/** Whether this runtime has a usable localStorage. */
export function hasLocalStorage(): boolean {
  try {
    return typeof localStorage !== "undefined" && localStorage !== null;
  } catch {
    return false;
  }
}

/** The form's kept session id, made and kept on first use. */
export function stableSessionToken(schemaId: string): string {
  try {
    const found = localStorage.getItem(keyFor(schemaId));
    if (found) {
      return found;
    }
    const token = generateSessionToken();
    localStorage.setItem(keyFor(schemaId), token);
    return token;
  } catch {
    return generateSessionToken();
  }
}

export function forgetSessionToken(schemaId: string): void {
  try {
    localStorage.removeItem(keyFor(schemaId));
  } catch {
    // Nothing kept, nothing to forget.
  }
}
