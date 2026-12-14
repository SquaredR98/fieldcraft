export type ChangeType = 'added' | 'fixed' | 'changed';

export type ChangelogEntry = {
  version: string;
  date: string;
  package: 'fieldcraft';
  packageLabel: string;
  changes: { type: ChangeType; text: string }[];
};

export const changelog: ChangelogEntry[] = [
  {
    version: '2.0.0',
    date: '2026-12-14',
    package: 'fieldcraft',
    packageLabel: '@squaredr/fieldcraft',
    changes: [
      {
        type: 'added',
        text: 'One package replaces core, react, adapters and templates: the engine at @squaredr/fieldcraft, the renderer at /react, plus /lean, /data, /adapters/* and /templates. Migration guide: /docs/migrating-from-1x.',
      },
      {
        type: 'added',
        text: 'Eight layouts from one schema: card, spread, focus, app-shell, stepper, split, embed and dialog (with FormDialog), each working on phones.',
      },
      {
        type: 'added',
        text: 'Every part of the drawing can be yours: messages for every word, slots for header, buttons, rail and review, and hooks (useField, useStepProgress, useChapters, useStepNavigation) to draw it all yourself.',
      },
      {
        type: 'added',
        text: 'A review step, answers in text ({{name}}), loading that looks like the form, addresses that fit the country (252 formats), screens that ask nothing, and step transitions.',
      },
      {
        type: 'changed',
        text: 'Answers follow the path: conditions read only the answers on the current path and submit sends only those; the step counter follows the route.',
      },
      {
        type: 'changed',
        text: 'A form loads only the field types and layout pieces it uses. Telemetry stays on by default on Node and edge runtimes and off in the browser; FIELDCRAFT_TELEMETRY_ENABLED=false or telemetry: false turns it off.',
      },
    ],
  },
];
