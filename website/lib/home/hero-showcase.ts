import type { FormEngineSchema } from '@squaredr/fieldcraft';
import type { LayoutName } from '@squaredr/fieldcraft/react';
import type { HeroBrand } from '@/lib/home/hero-themes';
import type { Device } from '@/lib/playground/stage';

export const heroSchema = {
  id: 'open-account',
  version: '1.0.0',
  title: 'Open an account',
  submitAction: { type: 'callback' },
  settings: { displayMode: 'stepped', allowDraftSave: false },
  onComplete: { type: 'message', message: 'Account requested. Switch the variation: same schema, same answers.' },
  sections: [
    {
      id: 'about',
      title: 'About you',
      description: 'So we know who we are talking to.',
      questions: [
        { id: 'name', type: 'short_text', label: 'Full name', required: true },
        { id: 'email', type: 'email', label: 'Work email', required: true },
        { id: 'country', type: 'country_select', label: 'Country' },
      ],
    },
    {
      id: 'account',
      title: 'Account',
      description: 'Pick what fits; the next step follows from it.',
      questions: [
        {
          id: 'account_type',
          type: 'single_select',
          label: 'Who is the account for, {{name|you}}?',
          required: true,
          options: [
            { value: 'personal', label: 'Just me' },
            { value: 'business', label: 'My business' },
          ],
        },
      ],
    },
    {
      id: 'business',
      title: 'Business',
      description: 'Shown only for a business account.',
      showIf: { field: 'account_type', operator: 'eq', value: 'business' },
      questions: [
        { id: 'company', type: 'short_text', label: 'Company name', required: true },
        {
          id: 'team_size',
          type: 'single_select',
          label: 'Team size',
          options: [
            { value: '1-10', label: '1–10' },
            { value: '11-50', label: '11–50' },
            { value: '51-250', label: '51–250' },
          ],
        },
      ],
    },
    {
      id: 'finish',
      title: 'Finish',
      description: 'Last step.',
      questions: [
        {
          id: 'updates',
          type: 'multi_select',
          label: 'Send me',
          options: [
            { value: 'product', label: 'Product updates' },
            { value: 'billing', label: 'Billing notices' },
          ],
        },
      ],
    },
  ],
} satisfies FormEngineSchema;

export const heroPrefill: Record<string, unknown> = {
  name: 'Elena Rostova',
  email: 'elena@rostova.example',
  country: 'DE',
  account_type: 'business',
  company: 'Rostova Studio',
  team_size: '11-50',
};

export type HeroWorld = {
  name: string;
  layout: LayoutName;
  displayMode: 'stepped' | 'conversational' | 'classic';
  review: boolean;
  brand: HeroBrand;
  device: Device;
};

export const heroWorlds: HeroWorld[] = [
  { name: 'Intake', layout: 'focus', displayMode: 'conversational', review: false, brand: 'clinic', device: 'phone' },
  { name: 'Onboarding', layout: 'split', displayMode: 'stepped', review: false, brand: 'studio', device: 'desktop' },
  { name: 'Application', layout: 'stepper', displayMode: 'stepped', review: true, brand: 'bank', device: 'desktop' },
  { name: 'Back office', layout: 'spread', displayMode: 'classic', review: false, brand: 'desk', device: 'desktop' },
];

/** The section a fresh visit opens on, so the form starts mid-journey. */
export const HERO_START_SECTION = 'account';
