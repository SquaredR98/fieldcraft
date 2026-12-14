"use client";

import { usePlaygroundShell } from "@/hooks/playground/usePlaygroundShell";
import { playgroundThemes } from "@/lib/playground/theme";
import { SkeletonCheckColumn } from "../SkeletonCheckColumn";
import "./styles.css";

type Props = { layout: "card" | "spread" };

/**
 * Every field type, real beside its loading skeleton, in one layout. A
 * skeleton is right when its field takes exactly the real field's space.
 */
export function SkeletonCheckView({ layout }: Props) {
  const { scheme } = usePlaygroundShell();
  const theme = playgroundThemes[scheme];
  return (
    <div className="fc-pg-skcheck" data-layout={layout}>
      <SkeletonCheckColumn title="Real" skeleton={false} layout={layout} theme={theme} />
      <SkeletonCheckColumn title="Skeleton" skeleton layout={layout} theme={theme} />
    </div>
  );
}
