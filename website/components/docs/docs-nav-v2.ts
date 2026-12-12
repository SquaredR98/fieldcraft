import type { DocNavItem, DocNavSection } from './docs-types';

// The 2.0 docs' sidebar (content/docs-v2), shown only by the development
// preview at /docs-v2. At release it replaces docs-nav.ts, with base '/docs'.
// A test keeps it in step with the files.

const base = '/docs-v2';

export const docsNavV2: DocNavSection[] = [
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
      { title: 'Multi-step forms', href: `${base}/core-concepts/multi-step-forms` },
      { title: 'Display modes', href: `${base}/core-concepts/display-modes` },
      { title: 'Telemetry', href: `${base}/core-concepts/telemetry` },
    ],
  },
  {
    label: 'React',
    items: [
      { title: 'Form and FormRenderer', href: `${base}/react/form-renderer` },
      { title: 'Layouts', href: `${base}/react/layouts`, badge: 'New' },
      { title: 'Hooks', href: `${base}/react/hooks` },
      { title: 'Theming', href: `${base}/react/theming` },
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
    label: 'Pro',
    items: [
      { title: 'Visual builder', href: `${base}/pro/visual-builder`, badge: 'Pro' },
      { title: 'Theme editor', href: `${base}/pro/theme-editor`, badge: 'Pro' },
      { title: 'Response viewer', href: `${base}/pro/response-viewer`, badge: 'Pro' },
      { title: 'Licence & activation', href: `${base}/pro/licence-and-activation` },
    ],
  },
  {
    label: 'Reference',
    items: [
      { title: 'Migrating from 1.x', href: `${base}/migrating-from-1x` },
      { title: 'Docs status', href: `${base}/STATUS`, badge: 'Preview' },
    ],
  },
];

export const allDocPagesV2: DocNavItem[] = docsNavV2.flatMap((s) => s.items);
