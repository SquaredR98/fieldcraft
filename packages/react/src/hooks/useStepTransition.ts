import { useState } from "react";
import { isDisplayType, type FormEngine } from "@squaredr/fieldcraft";
import { useEngineState } from "./useEngineState";

/** The step on screen and how it got there. */
export type StepTransition = {
  /** The current question (conversational) or section (stepped); `null` in classic mode. */
  stepId: string | null;
  previousStepId: string | null;
  /** From the respondent's path: `back` when they retraced it. `null` until the first move. */
  direction: "forward" | "back" | null;
  /** True until the respondent first moves. */
  isFirst: boolean;
  /** `section` in stepped mode; in conversational, `question` or `presentation` (a display step). */
  kind: "question" | "presentation" | "section" | null;
};

/** Which step is on screen and which way the respondent moved to reach it. */
export function useStepTransition(engine: FormEngine): StepTransition {
  const mode = engine.getSchema().settings?.displayMode ?? "stepped";
  const state = useEngineState(engine);
  const stepId =
    mode === "conversational" ? state.currentQuestionId : mode === "stepped" ? state.currentSectionId : null;
  const kind: StepTransition["kind"] =
    mode === "stepped"
      ? "section"
      : mode === "conversational"
        ? isDisplayType(engine.getQuestionById(stepId ?? "")?.type ?? "")
          ? "presentation"
          : "question"
        : null;
  const [seen, setSeen] = useState<Omit<StepTransition, "kind"> & { index: number }>({
    stepId,
    previousStepId: null,
    direction: null,
    isFirst: true,
    index: state.footprintIndex,
  });
  if (seen.stepId !== stepId) {
    const next = {
      stepId,
      previousStepId: seen.stepId,
      direction: state.footprintIndex < seen.index ? ("back" as const) : ("forward" as const),
      isFirst: false,
      index: state.footprintIndex,
    };
    setSeen(next);
    return { stepId, previousStepId: next.previousStepId, direction: next.direction, isFirst: false, kind };
  }
  return { stepId, previousStepId: seen.previousStepId, direction: seen.direction, isFirst: seen.isFirst, kind };
}
