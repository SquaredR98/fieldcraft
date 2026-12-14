import { isDisplayType } from "@squaredr/fieldcraft";
import type { FieldProps } from "../registry/field-registry";
import { useSlots } from "../slots/SlotsContext";
import { useGhost } from "../loading/LoadingContext";
import { useLayout } from "../layouts/LayoutContext";
import { useText } from "../messages/MessagesContext";
import { fieldMessages } from "../messages/field-messages";
import { skeletonShape } from "../utils/skeleton-shape";
import { useFormActions } from "./FormActionsContext";
import { usePart } from "../registry/lazy-parts";

const bar = (modifier: string) => <span className={`fc-skeleton fc-skeleton--${modifier}`} />;

/**
 * Stands in for any field while its text or code loads. It uses the real
 * field's markup and classes (label line, required mark, help text, the
 * control's boxes), so the arriving field takes exactly its place; text it
 * knows is masked, text it does not is a bar. A `FieldSkeleton` slot
 * replaces it.
 */
export function SkeletonField({ field }: FieldProps) {
  const { FieldSkeleton } = useSlots();
  const ghost = useGhost();
  const frame = useLayout();
  const t = useText(fieldMessages);
  const { atEnd } = useFormActions();
  // The shapes load on demand, from the moment fields start loading.
  const shapes = usePart("skeleton");
  if (FieldSkeleton) {
    return <FieldSkeleton field={field} shape={skeletonShape(field.type)} />;
  }
  if (field.type === "hidden" || !shapes) {
    return null;
  }
  const { ControlShape, DisplayShape, Masked } = shapes;
  const showText = ghost !== "bars";
  const body = isDisplayType(field.type) ? (
    <DisplayShape field={field} t={t} atEnd={atEnd} />
  ) : (
    <div data-slot="field" className="flex flex-col gap-1.5">
      {field.type !== "consent" &&
        (field.label && showText ? (
          <span className="text-sm font-medium leading-none">
            {field.label}
            {field.required && <span className="text-destructive"> *</span>}
          </span>
        ) : (
          bar("label")
        ))}
      {field.helpText && showText && field.type !== "consent" && (
        <p className="text-sm text-muted-foreground">{field.helpText}</p>
      )}
      {field.type === "consent" ? (
        <div className="flex flex-col gap-2">
          <div className="flex items-start gap-3">
            <span className="fc-skeleton-outline mt-0.5 size-4 shrink-0 rounded-[4px] border" />
            <Masked className="text-sm leading-relaxed">
              {String((field.config as { checkboxLabel?: string; text?: string } | undefined)?.checkboxLabel ?? field.label)}
            </Masked>
          </div>
          {(field.config as { expandableText?: string } | undefined)?.expandableText && (
            <Masked className="self-start text-xs">{t("consent.readMore")}</Masked>
          )}
        </div>
      ) : (
        <ControlShape field={field} layout={frame.choices} keys={frame.keys} t={t} />
      )}
    </div>
  );
  return (
    <div className="fc-skeleton-field" data-slot="field-skeleton" data-field-type={field.type} aria-hidden="true">
      {body}
    </div>
  );
}
