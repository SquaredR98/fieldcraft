import type { FormEngine } from "@squaredr/fieldcraft";
import { useEngineState } from "./useEngineState";
import {
  chapters,
  stepNavigation,
  reviewSections,
  stepList,
  stepProgress,
  type Chapters,
  type ReviewSection,
  type StepList,
  type StepNavigation,
  type StepProgress,
} from "../utils/steps";

/** Where the respondent is, in the display mode's steps; `null` in classic mode. */
export function useStepProgress(engine: FormEngine): StepProgress | null {
  return stepProgress(engine, useEngineState(engine));
}

/** The sections as chapters, as the `focus` header shows them. */
export function useChapters(engine: FormEngine): Chapters {
  return chapters(engine, useEngineState(engine));
}

/** Back and forward for the display mode, for your own buttons. */
export function useStepNavigation(engine: FormEngine): StepNavigation {
  return stepNavigation(engine, useEngineState(engine));
}

/** The sections as steps with their status, as the `stepper` rail shows them. */
export function useStepList(engine: FormEngine): StepList {
  return stepList(engine, useEngineState(engine));
}

/** Every visible section with its answers and Edit, as the review step shows them. */
export function useReviewSections(engine: FormEngine): ReviewSection[] {
  return reviewSections(engine, useEngineState(engine));
}
