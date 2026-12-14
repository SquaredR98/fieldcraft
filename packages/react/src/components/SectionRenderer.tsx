import { useEffect, useRef } from "react";
import type {
  Section,
  FormEngine,
  FormEngineTheme,
} from "@squaredr/fieldcraft";
import type { FieldRegistry } from "../registry/field-registry";
import { FieldRenderer } from "./FieldRenderer";
import { inDrawOrder, placementStyle, type Placement } from "../layouts/placement";
import type { Layout } from "../layouts/layout";
import { cn } from "../utils/cn";
import { useInterpolate } from "../interpolation/InterpolationContext";
import { useFormLoading, useGhost } from "../loading/LoadingContext";
import { useDomId } from "../hooks/useDomId";

export type SectionRendererProps = {
  section: Section;
  engine: FormEngine;
  theme: FormEngineTheme;
  registry: FieldRegistry;
  autoFocus?: boolean;
  /** How fields fill the section's grid. Default `stack` (1.x). */
  placement?: Placement;
  /** `card` (1.x) or `page`: laid on the page, separated by rules. */
  shell?: Layout["shell"];
  /** The layout's default presentation; `section.presentation` wins. */
  sections?: Layout["sections"];
};

const TITLE_CLASS: Record<Layout["sections"], string> = {
  full: "text-lg font-semibold text-foreground",
  compact: "fc-section-title--compact",
  hidden: "sr-only",
};

const sectionVariants: Record<string, string> = {
  card: "bg-card text-card-foreground rounded-xl border border-border px-6 py-7 shadow-sm",
  bordered: "border border-border rounded-xl px-6 py-7",
  flat: "p-0",
};

export function SectionRenderer({
  section,
  engine,
  theme,
  registry,
  autoFocus,
  placement = "stack",
  shell = "card",
  sections = "full",
}: SectionRendererProps) {
  const domId = useDomId();
  const state = engine.getState();
  const visibleFields = engine.getVisibleFields(section.id);
  const sectionRef = useRef<HTMLElement>(null);
  const fill = useInterpolate();
  const loading = useFormLoading().status === "loading";
  const ghost = useGhost();

  const sectionLayout = theme.layout?.sectionLayout ?? "card";
  const presentation = section.presentation ?? sections;
  const frameClass =
    shell === "page" || shell === "focus" || shell === "split" || shell === "stepper" || shell === "embed" || shell === "dialog"
      ? "fc-section--page"
      : (sectionVariants[sectionLayout] ?? sectionVariants.card);
  const fields = inDrawOrder(visibleFields);

  useEffect(() => {
    if (!autoFocus || !sectionRef.current) return;
    const focusable = sectionRef.current.querySelector<HTMLElement>(
      'input:not([type="hidden"]), select, textarea, button:not([type="button"]), [tabindex="0"]'
    );
    focusable?.focus();
  }, [autoFocus, section.id]);

  // Embedded in someone else's page, a section adds no landmark of its own.
  const Frame = shell === "embed" ? "div" : "section";
  return (
    <Frame
      ref={sectionRef as React.RefObject<HTMLDivElement>}
      className={cn("flex flex-col gap-6", frameClass)}
      aria-labelledby={shell === "embed" ? undefined : domId(`fc-section-title-${section.id}`)}
    >
      {section.title && !ghost && (
        <h2 id={domId(`fc-section-title-${section.id}`)} className={TITLE_CLASS[presentation]}>
          {fill(section.title)}
        </h2>
      )}
      {section.description && presentation === "full" && !ghost && (
        <p className="text-sm text-muted-foreground -mt-2">{fill(section.description)}</p>
      )}
      {ghost === "text" && section.title && (
        <p className={TITLE_CLASS[presentation]}>{fill(section.title)}</p>
      )}
      {ghost === "text" && section.description && presentation === "full" && (
        <p className="text-sm text-muted-foreground -mt-2">{fill(section.description)}</p>
      )}
      {(ghost === "bars" || (!ghost && loading && !section.title)) && presentation !== "hidden" && (
        <span className={`fc-skeleton fc-skeleton--section-${presentation}`} aria-hidden="true" />
      )}
      {ghost === "bars" && section.description && presentation === "full" && (
        <span className="fc-skeleton fc-skeleton--section-description" aria-hidden="true" />
      )}

      <div className="fc-field-grid">
        {fields.map((field) => (
          <FieldRenderer
            key={field.id}
            field={field}
            value={state.values[field.id]}
            error={state.errors[field.id]}
            notices={state.notices[field.id]}
            touched={!!state.touched[field.id]}
            disabled={engine.isFieldDisabled(field.id)}
            readonly={engine.isFieldReadonly(field.id)}
            onChange={(val) => engine.setValue(field.id, val)}
            onBlur={() => engine.touchField(field.id)}
            onFocus={() => engine.focusField(field.id)}
            theme={theme}
            registry={registry}
            fieldValues={state.values}
            placement={placementStyle(field, placement)}
          />
        ))}
      </div>
    </Frame>
  );
}
