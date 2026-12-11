/**
 * Development-only messages for the developer, never the respondent. Each
 * fires once per field type per session: a warning that repeats on every
 * render is noise the developer learns to ignore, and one that reaches a
 * production console is noise their users' devtools inherit.
 */

export function isDev(): boolean {
  // Guarded against every access: a bundler may leave `process` undefined in
  // a browser build.
  try {
    return (
      typeof globalThis !== "undefined" &&
      typeof (globalThis as { process?: { env?: Record<string, string> } }).process !==
        "undefined" &&
      (globalThis as { process?: { env?: Record<string, string> } }).process?.env?.NODE_ENV !==
        "production"
    );
  } catch {
    return false;
  }
}

const unsupportedWarned = new Set<string>();

/**
 * Warns once, in development, that no component is registered for a type.
 *
 * Separate from the rendered output on purpose: a respondent must never be
 * shown an internal type name, so the visible error is development-only and
 * production renders nothing. This is the message that tells the DEVELOPER
 * what to do about it.
 */
export function warnUnsupportedField(fieldType: string): void {
  if (!isDev() || unsupportedWarned.has(fieldType)) {
    return;
  }
  unsupportedWarned.add(fieldType);

  console.warn(
    `[FieldCraft] No component is registered for the "${fieldType}" field ` +
      `type, so it rendered nothing.\n\n` +
      `Register a component for it:\n\n` +
      `    import { createFieldRegistry } from "@squaredr/fieldcraft/react";\n` +
      `    const components = createFieldRegistry({ ${fieldType}: MyComponent });\n` +
      `    <FormRenderer engine={engine} components={components} />\n\n` +
      `Nothing is shown to the person filling in the form: the field is ` +
      `skipped silently in production.`,
  );
}

/** Resets the once-per-session guard. Testing only. */
export function __resetDevWarnings(): void {
  unsupportedWarned.clear();
}
