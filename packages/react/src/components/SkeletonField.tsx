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
 * Stands in for any field while its text or code loads: the label (as text
 * when it is known), then the shape of the control. A `FieldSkeleton` slot
 * replaces it.
 */
export function SkeletonField({ field }: FieldProps) {
  const { FieldSkeleton } = useSlots();
  const ghost = useGhost();
  const shape = skeletonShape(field.type);
  if (FieldSkeleton) {
    return <FieldSkeleton field={field} shape={shape} />;
  }
  const labelled = !["none", "title", "screen", "block", "lines", "media"].includes(shape);
  return (
    <div className="fc-skeleton-field" data-slot="field-skeleton" data-field-type={field.type} aria-hidden="true">
      {labelled && (field.label && !ghost ? <span className="fc-skeleton-label">{field.label}</span> : bar("label"))}
      <Shape shape={shape} count={skeletonCount(field)} />
    </div>
  );
}
