import type { BentoCard } from '@/lib/bento';

/**
 * The four templates running live at the top of /templates. Each is dressed
 * in a layout the homepage bento does not show (it shows focus, stepper, card
 * and dialog), so the two pages together show all eight. They open on their
 * first step: no invented answers.
 */
export const featuredCards: BentoCard[] = [
  {
    templateId: 'event-registration',
    layout: 'spread',
    displayMode: 'classic',
    review: false,
    brand: 'studio',
    device: 'desktop',
    span: 8,
    prefill: {},
    advance: 0,
  },
  {
    templateId: 'time-off-request',
    layout: 'app-shell',
    displayMode: 'stepped',
    review: false,
    brand: 'bank',
    device: 'phone',
    span: 4,
    prefill: {},
    advance: 0,
  },
  {
    templateId: 'feedback-survey',
    layout: 'split',
    displayMode: 'stepped',
    review: false,
    brand: 'clinic',
    device: 'desktop',
    span: 6,
    prefill: {},
    advance: 0,
  },
  {
    templateId: 'feature-request',
    layout: 'embed',
    displayMode: 'stepped',
    review: false,
    brand: 'desk',
    device: 'page',
    span: 6,
    prefill: {},
    advance: 0,
  },
];
