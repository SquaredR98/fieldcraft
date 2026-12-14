import { layouts, type LayoutInput } from '@squaredr/fieldcraft/react';

/** The detail demos draw as cards, without buttons, compact. Client-only (the renderer is). */
export const detailsLayout: LayoutInput = {
  ...layouts.card,
  progress: 'none',
  navigation: 'none',
  density: 'compact',
  choices: 'horizontal',
};
