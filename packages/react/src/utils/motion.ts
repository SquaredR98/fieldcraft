/** A step's entrance: ours (`slide`, `fade`, `rise`), `none`, or a name your CSS styles. */
export type MotionStyle = "slide" | "fade" | "rise" | "none" | (string & {});

/** How steps come in: a style, or each part on its own. */
export type Motion =
  | MotionStyle
  | {
      /** Every step after the first. Default `slide`. */
      enter?: MotionStyle;
      /** The first screen, on load. Default `none`. */
      first?: MotionStyle;
      /** A CSS time; fields in the step come in one after another, this far apart. */
      stagger?: string;
      /** A CSS time. Default 220ms. */
      duration?: string;
      /** A CSS length a slide or rise travels. Default 24px. */
      distance?: string;
    };

export type ResolvedMotion = {
  enter: MotionStyle;
  first: MotionStyle;
  stagger?: string;
  duration?: string;
  distance?: string;
};

export function resolveMotion(motion: Motion | undefined): ResolvedMotion {
  if (motion === undefined) {
    return { enter: "slide", first: "none" };
  }
  if (typeof motion === "string") {
    return { enter: motion, first: "none" };
  }
  return { ...motion, enter: motion.enter ?? "slide", first: motion.first ?? "none" };
}
