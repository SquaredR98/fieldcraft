// Present mode: ?present=1&format=16x9&pace=1400&autoplay=1
// The query string is untrusted, like the rest of the Lab's URL state.

export const FORMATS = {
  "16x9": { width: 1920, height: 1080, label: "16:9" },
  "1x1": { width: 1080, height: 1080, label: "1:1" },
  "4x5": { width: 1080, height: 1350, label: "4:5" },
  "9x16": { width: 1080, height: 1920, label: "9:16" },
} as const;

export type FormatKey = keyof typeof FORMATS;

/** Milliseconds between autoplayed steps. */
export const PACE = { min: 300, max: 8000, default: 1400 } as const;

export type PresentSettings = { format: FormatKey; pace: number; autoplay: boolean };

const isFormat = (value: string | null): value is FormatKey =>
  value !== null && Object.prototype.hasOwnProperty.call(FORMATS, value);

function readPace(raw: string | null): number {
  if (raw === null || !/^\d+$/.test(raw)) {
    return PACE.default;
  }
  return Math.min(PACE.max, Math.max(PACE.min, Number(raw)));
}

/** Present-mode settings from the query string, or null when present mode is off. */
export function resolvePresent(search: string): PresentSettings | null {
  const params = new URLSearchParams(search);
  if (params.get("present") !== "1") {
    return null;
  }
  const format = params.get("format");
  return {
    format: isFormat(format) ? format : "16x9",
    pace: readPace(params.get("pace")),
    autoplay: params.get("autoplay") === "1",
  };
}
