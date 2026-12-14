/** Which keys pick a choice: A, B, C…; 1, 2, 3…; your own list; or none. */
export type ChoiceKeys = "none" | "letters" | "numbers" | readonly string[];

/** The key shown on the option at `index`, or `undefined` when it has none. */
export function choiceKey(keys: ChoiceKeys, index: number): string | undefined {
  if (keys === "letters") {
    return index < 26 ? String.fromCharCode(65 + index) : undefined;
  }
  if (keys === "numbers") {
    return index < 9 ? String(index + 1) : undefined;
  }
  if (keys === "none") {
    return undefined;
  }
  return keys[index]?.toUpperCase();
}

/** The option index a pressed key picks, or -1. */
export function choiceIndex(keys: ChoiceKeys, pressed: string): number {
  if (pressed.length !== 1 || keys === "none") {
    return -1;
  }
  const key = pressed.toLowerCase();
  if (keys === "letters") {
    return /[a-z]/.test(key) ? key.charCodeAt(0) - 97 : -1;
  }
  if (keys === "numbers") {
    return /[1-9]/.test(key) ? Number(key) - 1 : -1;
  }
  return keys.findIndex((k) => k.toLowerCase() === key);
}
