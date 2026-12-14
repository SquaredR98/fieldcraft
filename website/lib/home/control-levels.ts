import type { FormEngineSchema } from '@squaredr/fieldcraft';
import type { LayoutName } from '@squaredr/fieldcraft/react';

export const controlSchema = {
  id: 'open-account',
  version: '1.0.0',
  title: 'Open an account',
  submitAction: { type: 'callback' },
  settings: { displayMode: 'stepped', allowDraftSave: false },
  onComplete: { type: 'message', message: "You're in. Switch level: the same answers are there." },
  sections: [
    {
      id: 'about',
      title: 'About you',
      questions: [
        { id: 'name', type: 'short_text', label: 'What should we call you?', required: true },
        { id: 'email', type: 'email', label: 'Your work email', required: true },
      ],
    },
    {
      id: 'plan',
      title: 'Plan',
      questions: [
        {
          id: 'plan',
          type: 'single_select',
          label: 'Which plan fits?',
          required: true,
          options: [
            { value: 'starter', label: 'Starter' },
            { value: 'team', label: 'Team' },
            { value: 'scale', label: 'Scale' },
          ],
        },
      ],
    },
  ],
} satisfies FormEngineSchema;

export const controlPrefill = { name: 'Elena Rostova' };

export type ControlLevel = {
  id: 'dropin' | 'frame' | 'own';
  name: string;
  /** One line under the name in the level list. */
  summary: string;
  tag: string;
  layout: LayoutName;
};

export const controlLevels: ControlLevel[] = [
  {
    id: 'dropin',
    name: 'Drop in',
    summary: 'One component and a schema. The whole form, drawn for you.',
    tag: '<Form>',
    layout: 'card',
  },
  {
    id: 'frame',
    name: 'Your frame',
    summary: 'Your header, your buttons, your words. Our fields inside.',
    tag: 'slots + messages',
    layout: 'app-shell',
  },
  {
    id: 'own',
    name: 'Your UI',
    summary: 'Draw every field yourself. The engine still validates and branches.',
    tag: 'useField',
    layout: 'card',
  },
];

/** Level 2's own words for the built-in buttons. */
export const frameMessages = { 'nav.next': 'Continue', 'nav.submit': 'Create account' };

export const controlCode: Record<ControlLevel['id'], string> = {
  dropin: `<Form schema={openAccount} onSubmit={save} />`,
  frame: `<Form
  schema={openAccount}
  layout="app-shell"
  slots={{ Header: BrandHeader, Navigation: BrandButtons }}
  messages={{ 'nav.next': 'Continue', 'nav.submit': 'Create account' }}
  onSubmit={save}
/>`,
  own: `function NameTurn({ engine }) {
  const name = useField(engine, 'name')
  return (
    <ChatTurn question={name.label}>
      <input
        {...name.inputProps}
        value={name.value ?? ''}
        onChange={(e) => name.setValue(e.target.value)}
      />
    </ChatTurn>
  )
}`,
};
