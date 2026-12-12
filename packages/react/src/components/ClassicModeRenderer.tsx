import type { FormEngine, FormEngineTheme } from "@squaredr/fieldcraft";
import type { FieldRegistry } from "../registry/field-registry";
import { SectionRenderer } from "./SectionRenderer";
import type { Placement } from "../layouts/placement";
import type { Layout } from "../layouts/layout";

export type ClassicModeRendererProps = {
  engine: FormEngine;
  theme: FormEngineTheme;
  registry: FieldRegistry;
  autoFocus?: boolean;
  placement?: Placement;
  shell?: Layout["shell"];
  sections?: Layout["sections"];
};

/**
 * Classic mode: renders ALL visible sections at once in a scrollable layout.
 * No section-level navigation buttons — the user scrolls through the form
 * and submits at the bottom.
 */
export function ClassicModeRenderer({
  engine,
  theme,
  registry,
  autoFocus,
  placement,
  shell,
  sections,
}: ClassicModeRendererProps) {
  const visibleSections = engine.getVisibleSections();

  return (
    <div className="fc-mode-classic flex flex-col gap-8">
      {visibleSections.map((section) => (
        <SectionRenderer
          key={section.id}
          section={section}
          engine={engine}
          theme={theme}
          registry={registry}
          autoFocus={autoFocus && section.id === visibleSections[0]?.id}
          placement={placement}
          shell={shell}
          sections={sections}
        />
      ))}
    </div>
  );
}
