import { deepEqual } from "@squaredr/fieldcraft-core";
import type { Check } from "./types";

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Plain objects in `expected` match as subsets — one check per listed key.
 * Arrays and primitives must be deep-equal, so order and length count.
 */
export function matchSubset(expected: unknown, actual: unknown, label: string): Check[] {
  if (isPlainObject(expected)) {
    const source = isPlainObject(actual) ? actual : {};
    return Object.keys(expected).flatMap((key) =>
      matchSubset(expected[key], source[key], `${label}.${key}`),
    );
  }
  return [{ label, passed: deepEqual(expected, actual), expected, actual }];
}
