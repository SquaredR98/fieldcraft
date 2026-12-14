import { layouts, type LayoutInput } from '@squaredr/fieldcraft/react';

/** The detail demos draw bare: no frame, no buttons, compact. Client-only (the renderer is). */
export const detailsLayout: LayoutInput = {
  ...layouts.embed,
  navigation: 'none',
  density: 'compact',
  choices: 'horizontal',
};
