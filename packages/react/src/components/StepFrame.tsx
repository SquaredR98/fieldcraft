import { useState, type CSSProperties, type ReactNode } from "react";
import { useFormLoading } from "../loading/LoadingContext";
import type { FormEngine } from "@squaredr/fieldcraft";
import { useLayout } from "../layouts/LayoutContext";
import { useStepTransition } from "../hooks/useStepTransition";
import { useReducedMotion } from "../hooks/useReducedMotion";
import { useSlots } from "../slots/SlotsContext";
import { resolveMotion } from "../utils/motion";

/** Wraps the step on screen so it can animate in; a `StepTransition` slot replaces it. */
export function StepFrame({ engine, children }: { engine: FormEngine; children: ReactNode }) {
  const transition = useStepTransition(engine);
  const reducedMotion = useReducedMotion();
  const { StepTransition } = useSlots();
  const motion = resolveMotion(useLayout().motion);
  const loading = useFormLoading().status === "loading";
  // A step that was drawn as a skeleton fades in when its content arrives.
  const [seen, setSeen] = useState({ loading, step: transition.stepId, reveal: false });
  if (seen.loading !== loading || seen.step !== transition.stepId) {
    const sameStep = seen.step === transition.stepId;
    setSeen({ loading, step: transition.stepId, reveal: sameStep && seen.loading && !loading });
  }
  const reveal = seen.reveal;
  const style = transition.isFirst ? motion.first : motion.enter;
  const animate = !reveal && style !== "none" && (transition.isFirst || transition.direction !== null);

  if (StepTransition) {
    return (
      <StepTransition
        stepId={transition.stepId}
        direction={transition.direction}
        isFirst={transition.isFirst}
        kind={transition.kind}
        motion={animate ? style : "none"}
        reducedMotion={reducedMotion}
      >
        {children}
      </StepTransition>
    );
  }
  const vars = {
    "--fc-motion-duration": motion.duration,
    "--fc-motion-distance": motion.distance,
    "--fc-motion-stagger": motion.stagger,
  } as CSSProperties;
  return (
    <div
      key={transition.stepId ?? "form"}
      className="fc-step"
      data-motion={animate ? style : undefined}
      data-direction={transition.direction ?? undefined}
      data-kind={transition.kind ?? undefined}
      data-reveal={reveal ? "" : undefined}
      data-first={transition.isFirst && animate ? "" : undefined}
      data-stagger={motion.stagger ? "" : undefined}
      style={vars}
    >
      {children}
    </div>
  );
}
