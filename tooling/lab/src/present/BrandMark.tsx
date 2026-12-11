// The FieldCraft mark per the brand handoff: three stacked bars (core / react /
// Pro — outlined, filled, amber-outlined), the wordmark, and BY SQUAREDR.
export function BrandMark() {
  return (
    <div className="fc-present-brand" aria-label="FieldCraft by SquaredR">
      <span className="fc-present-brand__bars" aria-hidden="true">
        <i className="fc-present-brand__bar fc-present-brand__bar--core" />
        <i className="fc-present-brand__bar fc-present-brand__bar--react" />
        <i className="fc-present-brand__bar fc-present-brand__bar--pro" />
      </span>
      <span className="fc-present-brand__words">
        <span className="fc-present-brand__name">FieldCraft</span>
        <span className="fc-present-brand__by">by SquaredR</span>
      </span>
    </div>
  );
}
