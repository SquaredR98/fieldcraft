import { useCallback, useRef, useSyncExternalStore } from "react";
import type { FormEngine, FormState, LeanEngine } from "@squaredr/fieldcraft";

const isLean = (engine: FormEngine): engine is LeanEngine => "onContentChange" in engine;

/**
 * The engine's state, re-rendering when it changes. With a selector, the
 * component re-renders only when the selected value changes (compared with
 * `Object.is`, or `isEqual`).
 *
 * @example
 * const state = useEngineState(engine);
 * const name = useEngineState(engine, (s) => s.values.name);
 */
export function useEngineState(engine: FormEngine): FormState;
export function useEngineState<T>(
  engine: FormEngine,
  select: (state: FormState) => T,
  isEqual?: (a: T, b: T) => boolean,
): T;
export function useEngineState<T>(
  engine: FormEngine,
  select?: (state: FormState) => T,
  isEqual: (a: T, b: T) => boolean = Object.is,
): T | FormState {
  // The latest selector, so an inline lambda does not resubscribe every render.
  const selectRef = useRef(select);
  selectRef.current = select;
  const last = useRef<{ has: boolean; value?: T }>({ has: false });

  const subscribe = useCallback((onChange: () => void) => engine.subscribe(onChange), [engine]);
  const getSnapshot = useCallback(() => {
    const state = engine.getState();
    if (!selectRef.current) {
      return state;
    }
    const next = selectRef.current(state);
    if (last.current.has && isEqual(last.current.value as T, next)) {
      return last.current.value as T;
    }
    last.current = { has: true, value: next };
    return next;
  }, [engine, isEqual]);

  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

/**
 * A lean engine's text and loading status. Text arriving changes no engine
 * state (labels are updated in place), so this is what re-renders a
 * component when it does. On a full engine, nothing ever changes.
 */
export function useContentStatus(engine: FormEngine): "ready" | "loading" | "error" {
  const versionRef = useRef(0);
  const subscribe = useCallback(
    (onChange: () => void) => {
      if (!isLean(engine)) {
        return () => {};
      }
      const bump = () => {
        versionRef.current += 1;
        onChange();
      };
      const offContent = engine.onContentChange(bump);
      const offStatus = engine.onContentStateChange(bump);
      return () => {
        offContent();
        offStatus();
      };
    },
    [engine],
  );
  const getVersion = useCallback(() => versionRef.current, []);
  useSyncExternalStore(subscribe, getVersion, getVersion);
  return isLean(engine) ? engine.getContentState().status : "ready";
}
