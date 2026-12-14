import type { LayoutName } from '@squaredr/fieldcraft/react';
import type { HeroBrand } from '@/lib/home/hero-themes';

/** One template in a bento (homepage, /templates): how it is dressed and where it opens. */
export type BentoCard = {
  templateId: string;
  layout: LayoutName;
  displayMode: 'stepped' | 'conversational' | 'classic';
  review: boolean;
  brand: HeroBrand;
  /** drawer: over a faded help-centre page. page: embedded in a faded changelog page. */
  device: 'phone' | 'desktop' | 'drawer' | 'page';
  span: 4 | 6 | 8;
  /** Answers already given, so the form opens mid-journey. */
  prefill: Record<string, unknown>;
  /** Steps (or questions, in conversational mode) to move forward after prefill. */
  advance: number;
};
