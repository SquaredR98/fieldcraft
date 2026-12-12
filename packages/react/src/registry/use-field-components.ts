import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEngineSchema } from "@squaredr/fieldcraft";
import type { FieldRegistry } from "./field-registry";
import { hasFieldLoader, isFieldLoaded, loadedFields, loadField, typesIn } from "./lazy-fields";

/**
 * The field components a form draws with: the built-in types its schema
 * names, loaded in one batch, merged under the caller's own `components`.
 * Types the caller supplies are never fetched; unknown types do not block.
 * While anything is missing, `status` is "loading" (or "error", with retry).
 */
export function useFieldComponents(schema: FormEngineSchema, components?: FieldRegistry) {
  const needed = useMemo(
    () => typesIn(schema).filter((type) => !components?.[type as keyof FieldRegistry] && hasFieldLoader(type)),
    [schema, components],
  );
  const missing = needed.filter((type) => !isFieldLoaded(type));
  const [, setLoadedCount] = useState(0);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  const missingKey = missing.join(",");
  useEffect(() => {
    if (missingKey === "") return;
    let live = true;
    setFailed(false);
    Promise.all(missingKey.split(",").map(loadField)).then(
      () => live && setLoadedCount((n) => n + 1),
      () => live && setFailed(true),
    );
    return () => {
      live = false;
    };
  }, [missingKey, attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  const status = missing.length === 0 ? "ready" : failed ? "error" : "loading";
  const registry: FieldRegistry = { ...loadedFields(), ...components };
  return { registry, status, retry } as const;
}
