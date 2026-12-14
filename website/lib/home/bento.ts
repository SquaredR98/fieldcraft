import type { LayoutName } from '@squaredr/fieldcraft/react';
import type { HeroBrand } from '@/lib/home/hero-themes';

/** One template in the homepage bento: how it is dressed and where it opens. */
export type BentoCard = {
  templateId: string;
  layout: LayoutName;
  displayMode: 'stepped' | 'conversational';
  review: boolean;
  brand: HeroBrand;
  device: 'phone' | 'desktop' | 'drawer';
  span: 4 | 6 | 8;
  /** Answers already given, so the form opens mid-journey. */
  prefill: Record<string, unknown>;
  /** Steps (or questions, in conversational mode) to move forward after prefill. */
  advance: number;
};

export const bentoCards: BentoCard[] = [
  {
    templateId: 'nps-survey',
    layout: 'focus',
    displayMode: 'conversational',
    review: false,
    brand: 'clinic',
    device: 'phone',
    span: 4,
    prefill: { nps_score: 9 },
    advance: 1,
  },
  {
    templateId: 'job-application',
    layout: 'stepper',
    displayMode: 'stepped',
    review: true,
    brand: 'bank',
    device: 'desktop',
    span: 8,
    prefill: {
      first_name: 'Elena',
      last_name: 'Rostova',
      email: 'elena@rostova.example',
      phone: '+49 151 2345678',
      location: 'Berlin, Germany',
    },
    advance: 1,
  },
  {
    templateId: 'bug-report',
    layout: 'card',
    displayMode: 'stepped',
    review: false,
    brand: 'desk',
    device: 'desktop',
    span: 6,
    prefill: {
      name: 'Kai Moreno',
      email: 'kai@moreno.example',
      title: 'Export button does nothing on Safari',
      severity: 'high',
    },
    advance: 1,
  },
  {
    templateId: 'contact-form',
    layout: 'dialog',
    displayMode: 'stepped',
    review: false,
    brand: 'studio',
    device: 'drawer',
    span: 6,
    prefill: { name: 'Priya Nair', email: 'priya@nair.example' },
    advance: 0,
  },
];
