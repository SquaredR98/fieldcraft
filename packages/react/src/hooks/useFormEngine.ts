import type { EngineOptions, FormEngine, FormEngineSchema, FormState } from "@squaredr/fieldcraft";
import { useEngine } from "./useEngine";
import { useEngineState } from "./useEngineState";

export type UseFormEngineReturn = FormEngine & { state: FormState };

/**
 * The 1.x hook: the engine's methods plus a reactive `state`, in one object.
 * In 2.0 it is `useEngine` + `useEngineState`. The methods come from the real
 * engine, so 2.0 additions such as `goToStep` are always there (1.x listed
 * them by hand, and missed new ones). Prefer `useEngine`, which returns the
 * engine itself.
 *
 * @example
 * const { state, setValue, submit } = useFormEngine(schema, { onSubmit });
 */
export function useFormEngine(
  schema: FormEngineSchema,
  options?: EngineOptions,
): UseFormEngineReturn {
  const engine = useEngine(schema, options);
  const state = useEngineState(engine);
  return { ...engine, state };
}
