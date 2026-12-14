import type { FormEngineSchema } from '@squaredr/fieldcraft';

export const loadingSchema = {
  id: 'details-loading',
  version: '1.0.0',
  title: 'Loading',
  submitAction: { type: 'callback' },
  settings: { displayMode: 'stepped', allowDraftSave: false },
  sections: [
    {
      id: 'team',
      title: 'Your team',
      presentation: 'hidden',
      questions: [
        { id: 'company', type: 'short_text', label: 'Company' },
        { id: 'size', type: 'dropdown', label: 'Team size', options: [{ value: 's', label: '1–10' }] },
        { id: 'notes', type: 'long_text', label: 'Anything else?' },
      ],
    },
  ],
} satisfies FormEngineSchema;

export const addressSchema = {
  id: 'details-address',
  version: '1.0.0',
  title: 'Address',
  submitAction: { type: 'callback' },
  settings: { displayMode: 'classic', allowDraftSave: false },
  sections: [
    {
      id: 'ship',
      title: 'Shipping',
      presentation: 'hidden',
      questions: [
        { id: 'name', type: 'hidden', label: 'Name' },
        {
          id: 'address',
          type: 'address',
          label: 'Where should we send it, {{name|friend}}?',
          config: { type: 'address', fields: ['country', 'zip', 'state', 'city'], defaultCountry: 'IN' },
        },
      ],
    },
  ],
} satisfies FormEngineSchema;

export type AddressSample = { label: string; value: Record<string, string> };

export const addressSamples: Record<'IN' | 'US' | 'GB', AddressSample> = {
  IN: { label: 'IN', value: { country: 'IN', zip: '560001', state: 'Karnataka', city: 'Bengaluru' } },
  US: { label: 'US', value: { country: 'US', zip: '94103', state: 'CA', city: 'San Francisco' } },
  GB: { label: 'GB', value: { country: 'GB', zip: 'SW1A 1AA', city: 'London' } },
};

export const pathSchema = {
  id: 'details-path',
  version: '1.0.0',
  title: 'Path',
  submitAction: { type: 'callback' },
  settings: { displayMode: 'classic', allowDraftSave: false },
  sections: [
    {
      id: 'who',
      title: 'Who',
      presentation: 'hidden',
      questions: [
        {
          id: 'account_type',
          type: 'single_select',
          label: 'Who is the account for?',
          options: [
            { value: 'personal', label: 'Just me' },
            { value: 'business', label: 'My business' },
          ],
        },
        {
          id: 'company',
          type: 'short_text',
          label: 'Company',
          showIf: { field: 'account_type', operator: 'eq', value: 'business' },
        },
        { id: 'email', type: 'email', label: 'Work email' },
      ],
    },
  ],
} satisfies FormEngineSchema;

export const pathPrefill = {
  account_type: 'business',
  company: 'Rostova Studio',
  email: 'elena@rostova.example',
};
