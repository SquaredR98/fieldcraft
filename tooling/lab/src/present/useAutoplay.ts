import { useCallback, useEffect, useRef, useState } from "react";
import type { Step } from "@squaredr/fieldcraft-scenarios";
import type { usePlayer } from "../usePlayer";

type Player = ReturnType<typeof usePlayer>;

/** Milliseconds per typed character: quick enough to watch, slow enough to read. */
export const TYPE_MS = 45;

function typeable(step: Step | undefined): string | undefined {
  if (step?.do !== "setValue" || typeof step.value !== "string" || step.value === "") {
    return undefined;
  }
  return step.value;
}

/**
 * Plays a scenario hands-free: wait one `pace`, then apply the next step.
 * A text value is typed one character at a time first, so a recording looks
 * like a person filling in the form rather than the field filling itself.
 */
export function useAutoplay(player: Player, settings: { pace: number; autoplay: boolean }) {
  const [playing, setPlaying] = useState(settings.autoplay);
  const { scenario, results, engineRef, liveEngine } = player;
  // Actions are rebuilt every render; timers must call the latest ones.
  const actions = useRef(player.actions);
  actions.current = player.actions;

  const done = results.length >= scenario.steps.length;
  const pace = settings.pace;

  useEffect(() => {
    if (!playing || done || !liveEngine) {
      return;
    }
    const step = scenario.steps[results.length];
    const text = typeable(step);
    const timers: ReturnType<typeof setTimeout>[] = [];
    if (text !== undefined && step.do === "setValue") {
      for (let i = 1; i <= text.length; i++) {
        const partial = text.slice(0, i);
        timers.push(
          setTimeout(() => engineRef.current?.setValue(step.field, partial), pace + i * TYPE_MS),
        );
      }
    }
    const typing = text === undefined ? 0 : text.length * TYPE_MS;
    timers.push(setTimeout(() => actions.current.step(), pace + typing));
    return () => timers.forEach(clearTimeout);
  }, [playing, done, liveEngine, results.length, scenario, pace, engineRef]);

  const toggle = useCallback(() => setPlaying((p) => !p), []);
  return { playing, toggle };
}

const isEditable = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));

/** Space plays or pauses, → applies one step, R resets. Ignored while typing in a field. */
export function usePresentKeys(player: Player, toggle: () => void) {
  const actions = useRef(player.actions);
  actions.current = player.actions;

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (isEditable(event.target)) {
        return;
      }
      if (event.key === " ") {
        event.preventDefault();
        toggle();
      } else if (event.key === "ArrowRight") {
        actions.current.step();
      } else if (event.key === "r" || event.key === "R") {
        actions.current.reset();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [toggle]);
}
