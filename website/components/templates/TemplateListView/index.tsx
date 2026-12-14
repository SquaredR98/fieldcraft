import { TemplateCard } from '@/components/templates/TemplateCard';
import { TemplateBento, type BentoEntry } from '@/components/shared/TemplateBento';
import type { Template, TemplateCategory } from '@/lib/templates';
import { categoryLabels } from '@/lib/templates';
import './styles.css';

interface TemplateListViewProps {
  templatesByCategory: Partial<Record<TemplateCategory, Template[]>>;
  categories: TemplateCategory[];
  totalCount: number;
  /** 2.0: templates running live above the list (the list then holds the rest). */
  featured?: BentoEntry[];
}

export function TemplateListView({
  templatesByCategory,
  categories,
  totalCount,
  featured,
}: TemplateListViewProps) {
  return (
    <div className="fc-tpl-list">
      {/* The backdrop belongs to the PAGE, not to the heading band —
          scoped to a section it would end on a hard horizontal edge
          where that section stops. It spans the full height and the
          mask fades it out, so there is no seam to see. */}
      <div className="fc-tpl-list__backdrop" aria-hidden="true">
        <div className="fc-v2-grid fc-v2-grid--center" />
        <div className="fc-tpl-list__glows">
          <i />
          <i />
        </div>
      </div>
      <header className="fc-tpl-list__masthead">
        <div className="fc-tpl-list__masthead-inner">
          <div className="fc-tpl-list__eyebrow">
            Templates &middot; {totalCount}
          </div>
          <h1 className="fc-tpl-list__h1">
            Production-ready form schemas
          </h1>
          <p className="fc-tpl-list__sub">
            {featured
              ? `MIT-licensed. Copy any schema, edit the fields, render it. The top ${featured.length} run live, each in its own layout and theme.`
              : 'MIT-licensed. Copy a schema, edit the fields, render with FieldCraft.'}
          </p>
        </div>
      </header>
      {featured && (
        <div className="fc-tpl-list__featured fc-v2-container">
          <TemplateBento entries={featured} schemaLinks />
        </div>
      )}
      <div className="fc-tpl-list__inner">
        {categories.map((cat) => {
          const templates = templatesByCategory[cat];
          if (!templates || templates.length === 0) return null;
          return (
            <section key={cat} className="fc-tpl-list__category">
              <h2 className="fc-tpl-list__category-title">
                {categoryLabels[cat]}
              </h2>
              {/* One shared-border block per category, only as wide as
                  its cells: six templates make a 3x2 block that fills
                  the row, one makes a single-cell block that stops
                  after one column. The width shows the size of the
                  category before you read a count. */}
              <div className="fc-tpl-list__grid">
                {templates.map((t) => (
                  <TemplateCard key={t.meta.id} meta={t.meta} variant="cell" />
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
