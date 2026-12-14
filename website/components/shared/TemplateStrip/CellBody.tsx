/** What a template cell shows; the cell itself is a link or a button. */
export type ShowcaseTemplate = {
  meta: {
    id: string;
    name: string;
    description: string;
    category: string;
    fieldCount: number;
    sectionCount: number;
    tags: string[];
  };
};

export function CellBody({ template }: { template: ShowcaseTemplate }) {
  const { meta } = template;
  return (
    <>
      <div className="fc-showcase__cell-head">
        <span className="fc-showcase__cell-cat">{meta.category}</span>
        <span className="fc-showcase__cell-stats">
          {meta.fieldCount} fields &middot; {meta.sectionCount}{' '}
          {meta.sectionCount === 1 ? 'section' : 'sections'}
        </span>
      </div>

      <h3 className="fc-showcase__cell-name">{meta.name}</h3>
      <p className="fc-showcase__cell-desc">{meta.description}</p>

      <div className="fc-showcase__cell-foot">
        <div className="fc-showcase__cell-tags">
          {meta.tags.slice(0, 2).map((tag) => (
            <span key={tag} className="fc-showcase__cell-tag">
              {tag}
            </span>
          ))}
        </div>
        <span className="fc-showcase__cell-id">
          <span className="fc-showcase__cell-id-pip" aria-hidden="true" />
          <span className="fc-showcase__cell-id-text">{meta.id}</span>
        </span>
      </div>
    </>
  );
}
