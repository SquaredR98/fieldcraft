import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { GhostProvider, useFormLoading } from "../loading/LoadingContext";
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
  const formLoading = useFormLoading();
  const loading = formLoading.status === "loading";
  // A step that was drawn as a skeleton fades in when its content arrives.
  // Whether this load's skeleton became visible (it waits delayMs first).
  const [shown, setShown] = useState(false);
  useEffect(() => {
    if (!loading) return;
    const timer = setTimeout(() => setShown(true), formLoading.delayMs);
    return () => clearTimeout(timer);
  }, [loading, formLoading.delayMs]);
  // On arrival: a skeleton that was showing crossfades (its copy, laid over
  // the step, fades out); one that never showed lets the step fade in.
  const [seen, setSeen] = useState({
    loading,
    step: transition.stepId,
    reveal: null as "fade" | "crossfade" | null,
    ghost: false,
    text: formLoading.reason === "fields",
  });
  if (seen.loading !== loading || seen.step !== transition.stepId) {
    const arrived = seen.step === transition.stepId && seen.loading && !loading;
    const reveal = arrived ? (shown ? "crossfade" : "fade") : null;
    const text = loading ? formLoading.reason === "fields" : seen.text;
    setSeen({ loading, step: transition.stepId, reveal, ghost: reveal === "crossfade", text });
    if (!loading && shown) {
      setShown(false);
    }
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
      data-reveal={reveal ?? undefined}
      data-first={transition.isFirst && animate ? "" : undefined}
      data-stagger={motion.stagger ? "" : undefined}
      style={vars}
    >
      {children}
      {seen.ghost && (
        <div
          className="fc-step__ghost"
          aria-hidden="true"
          inert
          onAnimationEnd={() => setSeen((s) => ({ ...s, ghost: false }))}
        >
          <GhostProvider mode={seen.text ? "text" : "bars"}>{children}</GhostProvider>
        </div>
      )}
    </div>
  );
}
