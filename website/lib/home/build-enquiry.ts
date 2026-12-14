import type { FormEngineSchema } from '@squaredr/fieldcraft';

export const buildOffer = [
  { title: 'The form, designed for your flow', body: 'Any of the eight layouts, on phones and desktops.' },
  { title: 'Wired to your database or API', body: 'Answers go straight to your own systems.' },
  { title: 'Your brand, light and dark', body: 'Themed to match the rest of your product.' },
  { title: 'Yours to own', body: 'The code, the schema and the data. No platform to rent.' },
];

export const buildPrice = 'Projects from $500, quoted per project.';

export const buildEnquirySchema = {
  id: 'build-enquiry',
  version: '1.0.0',
  title: 'Custom build enquiry',
  submitAction: { type: 'callback' },
  settings: { displayMode: 'classic', allowDraftSave: false, submitButton: { label: 'Send' } },
  onComplete: { type: 'message', message: "Thanks. I'll reply by email." },
  sections: [
    {
      id: 'project',
      title: 'Your project',
      presentation: 'hidden',
      questions: [
        {
          id: 'kind',
          type: 'single_select',
          label: 'What do you need built?',
          required: true,
          options: [
            { value: 'intake', label: 'Intake' },
            { value: 'application', label: 'Application' },
            { value: 'onboarding', label: 'Onboarding' },
            { value: 'other', label: 'Something else' },
          ],
        },
        { id: 'name', type: 'short_text', label: 'Your name', required: true, layout: { span: 6 } },
        { id: 'email', type: 'email', label: 'Your email', required: true, layout: { span: 6 } },
        { id: 'message', type: 'long_text', label: 'Anything I should know?', config: { type: 'long_text', rows: 3 } },
      ],
    },
  ],
} satisfies FormEngineSchema;
