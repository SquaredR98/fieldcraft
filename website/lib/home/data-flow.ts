import type { FormEngineSchema } from '@squaredr/fieldcraft';

export const dataFlowSchema = {
  id: 'early-access',
  version: '1.0.0',
  title: 'Early access',
  submitAction: { type: 'callback' },
  settings: {
    displayMode: 'classic',
    allowDraftSave: false,
    submitButton: { label: 'Send', loadingLabel: 'Sending…' },
  },
  onComplete: { type: 'message', message: 'Saved in your database.' },
  sections: [
    {
      id: 'you',
      title: 'Early access',
      presentation: 'hidden',
      questions: [
        { id: 'name', type: 'short_text', label: 'Name', required: true },
        { id: 'email', type: 'email', label: 'Work email', required: true },
        {
          id: 'plan',
          type: 'single_select',
          label: 'Plan',
          options: [
            { value: 'starter', label: 'Starter' },
            { value: 'team', label: 'Team' },
          ],
        },
      ],
    },
  ],
} satisfies FormEngineSchema;

export const dataFlowPrefill = { name: 'Elena Rostova', email: 'elena@rostova.example', plan: 'team' };

export type ResponseRow = { id: string; name: string; email: string; plan: string; at: string };

export const seedRows: ResponseRow[] = [
  { id: 'r1', name: 'Kai Moreno', email: 'kai@moreno.example', plan: 'starter', at: '2h ago' },
  { id: 'r2', name: 'Priya Nair', email: 'priya@nair.example', plan: 'team', at: '40m ago' },
];
