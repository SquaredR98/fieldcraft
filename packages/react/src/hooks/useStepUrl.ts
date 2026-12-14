import { useEffect, useRef } from "react";
import type { FormEngine, FormState } from "@squaredr/fieldcraft";

export type StepUrlOptions = {
  /** Query parameter that holds the step id. Default `"step"`. */
  param?: string;
  /** Read the step id from the URL. Default: the query parameter, via `window.location`. */
  read?: () => string | null;
  /** Write the step id to the URL. Default: the query parameter, via `history`. */
  write?: (stepId: string, how: { replace: boolean }) => void;
  /** Be told when the URL changes outside the form (Back, Forward). Default: `popstate`. */
  subscribe?: (onChange: () => void) => () => void;
};

const hasWindow = () => typeof window !== "undefined";

/** The current step: a question in conversational mode, a section otherwise. */
function stepOf(engine: FormEngine, state: FormState): string | null {
  const mode = engine.getSchema().settings?.displayMode;
  if (mode === "classic") {
    return null;
  }
  return (mode === "conversational" ? state.currentQuestionId : state.currentSectionId) || null;
}

function queryAdapter(param: string) {
  return {
    read: () => new URLSearchParams(window.location.search).get(param),
    write: (stepId: string, { replace }: { replace: boolean }) => {
      const url = new URL(window.location.href);
      url.searchParams.set(param, stepId);
      if (replace) {
        window.history.replaceState(window.history.state, "", url);
      } else {
        window.history.pushState(window.history.state, "", url);
      }
    },
    subscribe: (onChange: () => void) => {
      window.addEventListener("popstate", onChange);
      return () => window.removeEventListener("popstate", onChange);
    },
  };
}

/**
 * Keeps the current step in the URL. The URL is a request and the engine's
 * guard decides: a step named in the URL is opened only if `goToStep` allows
 * it (it is on the respondent's path, still shown, and nothing on the way is
 * invalid). Otherwise the URL is put back to where the respondent is.
 *
 * Moving to a new step pushes a history entry, so the browser's Back and
 * Forward walk the path, through the same guard. Classic mode has no steps,
 * so nothing is synced. Works with any router through `read`, `write` and
 * `subscribe`.
 *
 * @example
 * const engine = useEngine(schema);
 * useStepUrl(engine);
 * return <FormRenderer engine={engine} />;
 */
export function useStepUrl(engine: FormEngine, options: StepUrlOptions = {}): void {
  // The latest options, without re-running the effect when an inline object changes.
  const optionsRef = useRef(options);
  optionsRef.current = options;

  useEffect(() => {
    if (!hasWindow() || stepOf(engine, engine.getState()) === null) {
      return;
    }
    const fallback = queryAdapter(optionsRef.current.param ?? "step");
    const read = () => (optionsRef.current.read ?? fallback.read)();
    const write = (id: string, how: { replace: boolean }) =>
      (optionsRef.current.write ?? fallback.write)(id, how);
    const subscribe = optionsRef.current.subscribe ?? fallback.subscribe;

    // While the engine moves because the URL asked it to, the URL is already right.
    let followingUrl = false;

    /** Ask the guard for the step in the URL; if refused, put the URL back. */
    const followUrl = (replaceIfRefused: boolean) => {
      const wanted = read();
      const current = stepOf(engine, engine.getState());
      if (wanted && wanted !== current) {
        followingUrl = true;
        const moved = engine.goToStep(wanted);
        followingUrl = false;
        if (moved) {
          return;
        }
      }
      const now = stepOf(engine, engine.getState());
      if (now && now !== wanted) {
        write(now, { replace: replaceIfRefused });
      }
    };

    followUrl(true);
    let last = stepOf(engine, engine.getState());

    const offEngine = engine.subscribe((state) => {
      const now = stepOf(engine, state);
      if (now === last) {
        return;
      }
      last = now;
      if (now && !followingUrl) {
        write(now, { replace: false });
      }
    });
    const offUrl = subscribe(() => followUrl(true));

    return () => {
      offEngine();
      offUrl();
    };
  }, [engine]);
}
