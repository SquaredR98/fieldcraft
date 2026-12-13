import type { DocNavItem, DocNavSection } from './docs-types';

// The 2.0 docs' sidebar (content/docs-v2), in the order of its meta.json files.
// A test keeps it in step with the files. Pro pages are left out, as in 1.x,
// until they are rechecked at release.

export function docsNavV2(base = '/docs'): DocNavSection[] {
  return [
    {
      label: 'Getting started',
      items: [
        { title: 'Introduction', href: base },
        { title: 'Installation', href: `${base}/getting-started/installation` },
        { title: 'Your first form', href: `${base}/getting-started/your-first-form` },
        { title: 'Project structure', href: `${base}/getting-started/project-structure` },
      ],
    },
    {
      label: 'Core concepts',
      items: [
        { title: 'Schema anatomy', href: `${base}/core-concepts/schema-anatomy` },
        { title: 'Field types', href: `${base}/core-concepts/field-types` },
        { title: 'Conditional logic', href: `${base}/core-concepts/conditional-logic` },
        { title: 'Validation', href: `${base}/core-concepts/validation` },
        { title: 'Computed fields', href: `${base}/core-concepts/computed-fields` },
        { title: 'Answers in text', href: `${base}/core-concepts/answers-in-text` },
        { title: 'Multi-step forms', href: `${base}/core-concepts/multi-step-forms` },
        { title: 'Display modes', href: `${base}/core-concepts/display-modes` },
        { title: 'Compiled forms', href: `${base}/core-concepts/compiled-forms` },
        { title: 'The flow map format', href: `${base}/core-concepts/flow-map` },
        { title: 'Telemetry', href: `${base}/core-concepts/telemetry` },
      ],
    },
    {
      label: 'React',
      items: [
        { title: 'Form and FormRenderer', href: `${base}/react/form-renderer` },
        { title: 'Layouts', href: `${base}/react/layouts`, badge: 'New' },
        { title: 'Hooks', href: `${base}/react/hooks` },
        { title: 'Step URLs', href: `${base}/react/step-urls` },
        { title: 'Theming', href: `${base}/react/theming` },
        { title: 'Messages and translation', href: `${base}/react/messages` },
        { title: 'Your own UI (slots)', href: `${base}/react/slots` },
        { title: 'Loading', href: `${base}/react/loading` },
        { title: 'Custom field types', href: `${base}/react/custom-field-types` },
        { title: 'Templates', href: `${base}/react/templates` },
      ],
    },
    {
      label: 'Submission',
      items: [
        { title: 'Adapters overview', href: `${base}/submission/adapters-overview` },
        { title: 'Drafts & prefill', href: `${base}/submission/drafts-and-prefill` },
        { title: 'Server validation', href: `${base}/submission/server-validation` },
      ],
    },
    {
      label: 'Reference',
      items: [{ title: 'Migrating from 1.x', href: `${base}/migrating-from-1x` }],
    },
  ];
}

export const allDocPagesV2: DocNavItem[] = docsNavV2().flatMap((s) => s.items);
