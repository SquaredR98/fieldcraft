import type { FieldProps } from "../registry/field-registry";
import { useSlots } from "../slots/SlotsContext";
import { useGhost } from "../loading/LoadingContext";
import { skeletonCount, skeletonShape, type SkeletonShape } from "../utils/skeleton-shape";

const bar = (modifier: string, key?: number) => (
  <span key={key} className={`fc-skeleton fc-skeleton--${modifier}`} />
);

function Shape({ shape, count }: { shape: SkeletonShape; count: number }) {
  switch (shape) {
    case "none":
      return null;
    case "area":
      return bar("area");
    case "options":
      return (
        <span className="fc-skeleton-options">
          {Array.from({ length: count }, (_, i) => (
            <span key={i} className="fc-skeleton fc-skeleton--option" data-slot="skeleton-option" />
          ))}
        </span>
      );
    case "scale":
      return <span className="fc-skeleton-scale">{Array.from({ length: count }, (_, i) => bar("point", i))}</span>;
    case "drop":
      return bar("drop");
    case "stack":
      return <span className="fc-skeleton-stack">{[0, 1, 2].map((i) => bar("input", i))}</span>;
    case "row":
      return <span className="fc-skeleton-row">{[0, 1, 2].map((i) => bar("input", i))}</span>;
    case "grid":
      return <span className="fc-skeleton-grid">{Array.from({ length: 6 }, (_, i) => bar("cell", i))}</span>;
    case "check":
      return <span className="fc-skeleton-row">{bar("box")}{bar("line")}</span>;
    case "block":
      return bar("block");
    case "lines":
      return <span className="fc-skeleton-stack">{["line", "line", "line-short"].map((m, i) => bar(m, i))}</span>;
    case "title":
      return bar("title");
    case "media":
      return bar("media");
    case "screen":
      return (
        <span className="fc-skeleton-stack fc-skeleton-stack--center">
          {bar("title")}
          {bar("line")}
          {bar("button")}
        </span>
      );
    default:
      return bar("input");
  }
}

/**
 * Stands in for any field while its text or code loads. Its markup is the
 * real field wrapper's (label line, required mark, help text, spacing), so
 * the arriving field takes exactly its place; only the control is a shape.
 * A label not yet known is a bar of the label's height. A `FieldSkeleton`
 * slot replaces it.
 */
export function SkeletonField({ field }: FieldProps) {
  const { FieldSkeleton } = useSlots();
  const ghost = useGhost();
  const shape = skeletonShape(field.type);
  if (FieldSkeleton) {
    return <FieldSkeleton field={field} shape={shape} />;
  }
  const labelled = !["none", "title", "screen", "block", "lines", "media"].includes(shape);
  const showText = ghost !== "bars";
  return (
    <div className="fc-skeleton-field" data-slot="field-skeleton" data-field-type={field.type} aria-hidden="true">
      <div data-slot="field" className="flex flex-col gap-1.5">
        {labelled &&
          (field.label && showText ? (
            <span className="text-sm font-medium leading-none">
              {field.label}
              {field.required && <span className="text-destructive"> *</span>}
            </span>
          ) : (
            bar("label")
          ))}
        {labelled && field.helpText && showText && (
          <p className="text-sm text-muted-foreground">{field.helpText}</p>
        )}
        <Shape shape={shape} count={skeletonCount(field)} />
      </div>
    </div>
  );
}
