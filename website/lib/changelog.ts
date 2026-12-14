export type ChangeType = 'added' | 'fixed' | 'changed';

export type ChangelogEntry = {
  version: string;
  date: string;
  package: 'fieldcraft' | 'core' | 'react' | 'pro';
  packageLabel: string;
  /** Committed and documented, but never published to npm. */
  unreleased?: true;
  changes: { type: ChangeType; text: string }[];
};

export type PlannedItem = {
  title: string;
};

export type PlannedGroup = {
  period: string;
  items: PlannedItem[];
};

export const changelog: ChangelogEntry[] = [
  // ── 2.0 (first: on a same-day tie the homepage shows the first entry) ──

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

  // ── Core ──────────────────────────────────────────────

  {
    version: '1.14.0',
    date: '2026-12-14',
    package: 'core',
    packageLabel: '@squaredr/fieldcraft-core',
    changes: [
      {
        type: 'changed',
        text: 'The last 1.x feature release: 1.x is maintained until 31 December 2027 (security fixes and fixes for serious bugs). It carries 1.12.0 and 1.13.0, never published on their own: telemetry is on by default on Node and edge runtimes, off in browsers.',
      },
      {
        type: 'fixed',
        text: 'All 21 validation rule types load (seven were typed but rejected), applyIf and severity work, and the schema check no longer drops keys such as readonly and metadata.',
      },
    ],
  },

  {
    version: '1.12.0',
    date: '2026-10-23',
    package: 'core',
    unreleased: true,
    packageLabel: '@squaredr/fieldcraft-core',
    changes: [
      {
        type: 'changed',
        text: 'Anonymous telemetry is now on by default on Node and edge runtimes — it was opt-in. It stays OFF in browsers unless you explicitly enable it: createEngine() runs on every render, so a browser default would send an event per visitor per page load. Events come from builds, server renders and tests, not from your respondents.',
      },
      {
        type: 'changed',
        text: 'FIELDCRAFT_TELEMETRY_ENABLED=false now disables telemetry everywhere. Previously only truthy values were read, so the variable could not express an opt-out.',
      },
      {
        type: 'added',
        text: 'A one-off console notice on the first event, naming what is collected and how to turn it off.',
      },
      {
        type: 'fixed',
        text: 'The version reported in telemetry had drifted to 1.3.14 while core shipped 1.11.0, making version adoption unanswerable.',
      },
    ],
  },

  {
    version: '1.15.0',
    date: '2026-12-14',
    package: 'react',
    packageLabel: '@squaredr/fieldcraft-react',
    changes: [
      {
        type: 'changed',
        text: 'The last 1.x feature release: 1.x is maintained until 31 December 2027 (security fixes and fixes for serious bugs). It carries 1.14.0, never published on its own.',
      },
      {
        type: 'added',
        text: 'Notices under fields: severity warning and info messages show without blocking (needs core 1.14.0).',
      },
    ],
  },
  {
    version: '1.14.0',
    date: '2026-10-23',
    package: 'react',
    unreleased: true,
    packageLabel: '@squaredr/fieldcraft-react',
    changes: [
      {
        type: 'changed',
        text: 'A field type with no registered component no longer shows a red alert to the person filling in the form. It rendered role="alert" with the internal type name, which told the respondent nothing they could act on and made a screen reader announce it. The field now renders nothing in production; the notice is development-only.',
      },
      {
        type: 'added',
        text: 'onUnsupportedField on FormEngineRenderer. Since the field is silent in production, this is how you learn a schema names a type you cannot render.',
      },
      {
        type: 'added',
        text: 'A development console warning naming the missing type and the createFieldRegistry call that fixes it.',
      },
    ],
  },

  {
    version: '1.13.0',
    date: '2026-10-14',
    package: 'react',
    packageLabel: '@squaredr/fieldcraft-react',
    changes: [
      { type: 'fixed', text: 'Fourteen field components emitted a label pointing at an element that did not exist, so clicking it focused nothing and the field had no accessible name (WCAG 1.3.1, 4.1.2)' },
      { type: 'fixed', text: 'Composite fields now carry aria-invalid, aria-required and aria-describedby, so their errors and help text are announced' },
      { type: 'added', text: 'groupAria() and the FieldWrapper composite prop — for fields rendered as a group of controls rather than one focusable input' },
    ],
  },
  {
    version: '1.12.0',
    date: '2026-10-13',
    package: 'react',
    packageLabel: '@squaredr/fieldcraft-react',
    changes: [
      { type: 'added', text: 'A real <form> element in all three display modes — Enter now submits, password managers can offer to save, and screen readers get a form landmark' },
      { type: 'added', text: 'onSubmitError and SubmitErrorNotice — delivery failures were previously invisible to the respondent' },
      { type: 'added', text: 'labelFormat, helpTextFormat and contentFormat — a narrow markdown subset on the text of a question itself' },
      { type: 'changed', text: 'Nineteen field types now log a one-off development warning: they are scheduled for removal on 2027-07-01' },
    ],
  },
  {
    version: '1.11.0',
    date: '2026-10-13',
    package: 'core',
    packageLabel: '@squaredr/fieldcraft-core',
    changes: [
      { type: 'fixed', text: 'Async validators never ran — validateFieldAsync() was written, tested, and called from nowhere, so an async rule validated as if absent. Now runs on blur and as the submit gate' },
      { type: 'fixed', text: 'submit() had no re-entry guard, so two fast calls POSTed the response twice' },
      { type: 'fixed', text: 'Navigation could advance past an open async check, stranding the result on a hidden field' },
      { type: 'added', text: 'SubmitErrorDetail and FormState.validating — a consumer can branch on why a submission failed, and a renderer can show a pending state' },
    ],
  },
  {
    version: '1.7.0',
    date: '2026-08-27',
    package: 'core',
    packageLabel: '@squaredr/fieldcraft-core',
    changes: [
      { type: 'added', text: 'Repeater aggregate functions: SUM(), AVG(), COUNT(), MIN(), MAX() with dot-notation sub-field references' },
      { type: 'added', text: 'Per-row expressions inside aggregates: SUM({items.price} * {items.qty})' },
      { type: 'added', text: 'extractFieldRefs() now returns repeater parent IDs from dot-notation references' },
      { type: 'changed', text: 'Dev console banner version is now injected dynamically from package.json at build time' },
    ],
  },
  {
    version: '1.6.0',
    date: '2026-08-21',
    package: 'core',
    packageLabel: '@squaredr/fieldcraft-core',
    changes: [
      { type: 'changed', text: 'Preset exports removed — theming now uses auto-inherit from host page CSS variables' },
    ],
  },
  {
    version: '1.5.0',
    date: '2026-08-18',
    package: 'core',
    packageLabel: '@squaredr/fieldcraft-core',
    changes: [
      { type: 'added', text: 'Conversational display mode with question-level navigation' },
      { type: 'added', text: 'nextQuestion() / prevQuestion() engine methods' },
      { type: 'added', text: 'getVisibleQuestions() returns all visible input questions across sections' },
      { type: 'fixed', text: 'isStructuralField() now correctly identifies all 10 non-input types' },
    ],
  },
  {
    version: '1.4.1',
    date: '2026-08-10',
    package: 'core',
    packageLabel: '@squaredr/fieldcraft-core',
    changes: [
      { type: 'added', text: 'beforeSubmit hook for response interception' },
      { type: 'added', text: 'onEvent analytics callback with 10 event types' },
      { type: 'added', text: 'resetField(), resetForm(), getFieldState(), getChangedFields() engine methods' },
      { type: 'added', text: 'Schema utilities: cloneSchema, mergeSchemas, schemaDiff, migrateSchema' },
      { type: 'added', text: 'exportFormData() utility (JSON, CSV, flat formats)' },
      { type: 'added', text: 'Draft auto-save interval and schema versioning' },
      { type: 'added', text: 'Readonly field state support' },
      { type: 'added', text: '/validators and /testing subpath exports' },
    ],
  },
  {
    version: '1.4.0',
    date: '2026-07-28',
    package: 'core',
    packageLabel: '@squaredr/fieldcraft-core',
    changes: [
      { type: 'added', text: '6 new validators: integer, positiveNumber, alphanumeric, noSpecialChars, minItems, maxItems' },
      { type: 'added', text: '9 new condition operators: isEmpty, isNotEmpty, matchesRegex, dateAfter, dateBefore, arrayContains, and more' },
      { type: 'added', text: 'Expression functions: UPPER, LOWER, TRIM, LEN, CONCAT, TODAY, DATEDIFF, DATEADD, IF' },
      { type: 'added', text: 'Conditional validation with applyIf and severity levels (error/warning/info)' },
      { type: 'added', text: 'compareToField validator for field comparison rules' },
    ],
  },
  {
    version: '1.3.6',
    date: '2026-06-16',
    package: 'core',
    packageLabel: '@squaredr/fieldcraft-core',
    changes: [
      { type: 'fixed', text: 'Email regex now requires minimum 2 characters after last dot (TLD check)' },
      { type: 'fixed', text: 'Custom validator execution wrapped in try/catch — throwing validators no longer crash the form' },
    ],
  },
  {
    version: '1.3.0',
    date: '2026-05-27',
    package: 'core',
    packageLabel: '@squaredr/fieldcraft-core',
    changes: [
      { type: 'fixed', text: 'NaN guard in calculated fields — isNaN/isFinite checks prevent invalid computed values' },
      { type: 'fixed', text: 'Silent validator skip now logs warning instead of silently ignoring unknown validators' },
      { type: 'added', text: 'HTTP schema adapter caching with TTL' },
      { type: 'added', text: 'HTTP submit adapter retry with exponential backoff' },
    ],
  },
  {
    version: '1.2.0',
    date: '2026-05-19',
    package: 'core',
    packageLabel: '@squaredr/fieldcraft-core',
    changes: [
      { type: 'added', text: '10 content/visual field types for FormBuilder support: info_block, divider, spacer, section_header, page_break, welcome-screen, thank-you-screen, rich-text, image, video' },
    ],
  },
  {
    version: '1.1.0',
    date: '2026-05-16',
    package: 'core',
    packageLabel: '@squaredr/fieldcraft-core',
    changes: [
      { type: 'added', text: 'SchemaAdapter interface for loading/saving schemas from external sources' },
      { type: 'added', text: 'HttpSchemaAdapter with TTL caching' },
    ],
  },
  {
    version: '1.0.0',
    date: '2026-04-08',
    package: 'core',
    packageLabel: '@squaredr/fieldcraft-core',
    changes: [
      { type: 'added', text: 'Initial release: form engine with multi-section support, condition evaluator with 16 operators, expression parser, validation runner, draft manager, prefill resolver, HTTP adapter' },
    ],
  },

  // ── React ─────────────────────────────────────────────

  {
    version: '1.6.0',
    date: '2026-08-21',
    package: 'react',
    packageLabel: '@squaredr/fieldcraft-react',
    changes: [
      { type: 'changed', text: 'Preset exports removed — FormRenderer auto-inherits host page CSS variables when no theme prop is passed' },
    ],
  },
  {
    version: '1.4.0',
    date: '2026-08-18',
    package: 'react',
    packageLabel: '@squaredr/fieldcraft-react',
    changes: [
      { type: 'added', text: 'Display modes: classic (all sections visible), stepped (one section at a time), conversational (one question at a time)' },
      { type: 'added', text: 'ConversationalRenderer component for single-question-per-screen forms' },
    ],
  },
  {
    version: '1.2.11',
    date: '2026-07-14',
    package: 'react',
    packageLabel: '@squaredr/fieldcraft-react',
    changes: [
      { type: 'added', text: 'Full country list with phone codes for CountrySelectField and PhoneInternationalField' },
      { type: 'added', text: 'JSDoc documentation on all React hooks' },
    ],
  },
  {
    version: '1.2.0',
    date: '2026-05-22',
    package: 'react',
    packageLabel: '@squaredr/fieldcraft-react',
    changes: [
      { type: 'added', text: 'Exported UI primitives (Button, Input, Select, Card, etc.) for consumer reuse' },
    ],
  },
  {
    version: '1.1.0',
    date: '2026-05-19',
    package: 'react',
    packageLabel: '@squaredr/fieldcraft-react',
    changes: [
      { type: 'added', text: '10 content/visual field components: InfoBlock, Divider, Spacer, SectionHeader, PageBreak, WelcomeScreen, ThankYouScreen, RichText, Image, Video' },
      { type: 'changed', text: 'Core moved from dependencies to peerDependencies' },
    ],
  },
  {
    version: '1.0.0',
    date: '2026-04-08',
    package: 'react',
    packageLabel: '@squaredr/fieldcraft-react',
    changes: [
      { type: 'added', text: 'Initial release: FormEngineRenderer, 34 input field components, useFormEngine/useFieldValue/useFieldError/useSectionProgress hooks, CSS variable theming' },
    ],
  },

  // ── Pro ────────────────────────────────────────────────

  {
    version: '1.6.3',
    date: '2026-08-21',
    package: 'pro',
    packageLabel: '@squaredr/fieldcraft-pro',
    changes: [
      { type: 'fixed', text: 'ThemeEditor re-resolves theme from DOM when host page toggles dark/light mode (MutationObserver)' },
    ],
  },
  {
    version: '1.6.0',
    date: '2026-08-21',
    package: 'pro',
    packageLabel: '@squaredr/fieldcraft-pro',
    changes: [
      { type: 'added', text: 'PRESET_FAMILIES export — 5 preset families with light/dark variants' },
      { type: 'added', text: 'resolveThemeFromDOM() utility for reading host page CSS variables' },
      { type: 'added', text: 'All Pro components auto-inherit host page CSS variables (no theme prop needed)' },
      { type: 'changed', text: 'Presets moved from OSS to Pro as ThemeEditor exploration tools' },
    ],
  },
  {
    version: '1.4.0',
    date: '2026-08-18',
    package: 'pro',
    packageLabel: '@squaredr/fieldcraft-pro',
    changes: [
      { type: 'added', text: 'FormBuilder: logic flow map, template gallery, import/export, keyboard shortcuts, schemaUrl prop' },
      { type: 'added', text: 'ResponseViewer: search, bulk actions, statistics dashboard, timeline/card/detail views, custom field renderers' },
      { type: 'added', text: 'ThemeEditor: preset families, comparison view, palette generator, CSS/JSON export' },
    ],
  },
  {
    version: '1.2.0',
    date: '2026-07-14',
    package: 'pro',
    packageLabel: '@squaredr/fieldcraft-pro',
    changes: [
      { type: 'added', text: 'ResponseViewer: CSV export, pagination, column filtering, date range filtering' },
      { type: 'fixed', text: 'FormBuilder mobile-responsive sidebars with overlay toggles' },
      { type: 'fixed', text: 'ResponseViewer toolbar overflow and table horizontal scroll on narrow viewports' },
    ],
  },
  {
    version: '1.0.0',
    date: '2026-06-09',
    package: 'pro',
    packageLabel: '@squaredr/fieldcraft-pro',
    changes: [
      { type: 'added', text: 'FormBuilder: drag-and-drop form designer, schema editor, live preview, undo/redo, conditional logic UI, validation UI' },
      { type: 'added', text: 'ResponseViewer: table view with sortable columns, response detail view, CSV/JSON export' },
      { type: 'added', text: 'ThemeEditor: visual colour/typography/spacing/shape editor with real-time preview' },
      { type: 'added', text: 'FieldCraftProProvider for license key activation' },
    ],
  },
];

export const planned: PlannedGroup[] = [
  {
    period: 'September 2026',
    items: [
      { title: 'Embed IIFE build for hosted forms' },
      { title: 'Conditional logic visual builder (Pro)' },
      { title: 'i18n foundation (TranslationProvider)' },
    ],
  },
  {
    period: 'October 2026',
    items: [
      { title: 'Embed modes (Inline, Popup, Slider, Fullpage)' },
      { title: 'New fields: RichText (Tiptap), ColorPicker, Autocomplete' },
      { title: 'New adapters: MongoDB, REST' },
      { title: 'CSS-only mode (no Tailwind dependency)' },
      { title: 'Accessibility pass (aria-live, focus management)' },
    ],
  },
];
