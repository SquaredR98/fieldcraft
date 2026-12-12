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

const layoutWarned = new Set<string>();

/**
 * Warns once, in development, that a layout does not suit the display mode
 * and is drawn as `card` instead. A misfit renders, never errors.
 */
export function warnLayoutFallback(layout: string, displayMode: string, natural: string): void {
  const key = `${layout}/${displayMode}`;
  if (!isDev() || layoutWarned.has(key)) {
    return;
  }
  layoutWarned.add(key);

  console.warn(
    `[FieldCraft] The "${layout}" layout does not suit ${displayMode} mode, ` +
      `so the form is drawn with "card". For ${displayMode} forms, ${natural}.`,
  );
}

/** Resets the once-per-session guards. Testing only. */
export function __resetDevWarnings(): void {
  unsupportedWarned.clear();
  layoutWarned.clear();
}

/** Warns once, in development, that an explicit layout does not suit the display mode and is drawn as set. */
export function warnLayoutKept(displayMode: string, natural: string): void {
  const key = `kept/${displayMode}`;
  if (!isDev() || layoutWarned.has(key)) {
    return;
  }
  layoutWarned.add(key);

  console.warn(
    `[FieldCraft] This layout does not suit ${displayMode} mode; it is drawn as you set it. ` +
      `For ${displayMode} forms, ${natural}.`,
  );
}
