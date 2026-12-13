import type { DocNavItem, DocNavSection } from './docs-types';

// The 1.x docs' sidebar (content/docs): at /docs until 2.0 is live, then at
// /docs/v1.
export function docsNavV1(base = '/docs'): DocNavSection[] {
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
        { title: 'Multi-step forms', href: `${base}/core-concepts/multi-step-forms` },
        { title: 'Display modes', href: `${base}/core-concepts/display-modes` },
        { title: 'Telemetry', href: `${base}/core-concepts/telemetry` },
      ],
    },
    {
      label: 'React',
      items: [
        { title: '<FormEngineRenderer />', href: `${base}/react/form-renderer` },
        { title: 'Hooks', href: `${base}/react/hooks` },
        { title: 'Theming', href: `${base}/react/theming` },
        { title: 'Custom field types', href: `${base}/react/custom-field-types` },
        { title: 'Templates', href: `${base}/react/templates` },
      ],
    },
    /*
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
      { title: 'Templates', href: `${base}/pro/templates` },
      { title: 'Licence & activation', href: `${base}/pro/licence-and-activation` },
    ],
  },
  */
    {
      label: 'Reference',
      items: [{ title: 'Deprecations', href: `${base}/deprecations` }],
    },
  ];
}

/** Flat list of all doc pages for prev/next navigation */
export const allDocPages: DocNavItem[] = docsNavV1().flatMap((s) => s.items);

/** "Section / Page" for the page at `pathname`, from a sidebar. */
export function getBreadcrumb(pathname: string, nav: DocNavSection[]): string | null {
  const section = nav.find((s) => s.items.some((item) => item.href === pathname));
  const page = section?.items.find((item) => item.href === pathname);
  return section && page ? `${section.label} / ${page.title}` : null;
}

/** Get prev and next page relative to current path */
export function getDocPagination(currentPath: string, pages: DocNavItem[] = allDocPages) {
  const idx = pages.findIndex((p) => p.href === currentPath);
  return {
    prev: idx > 0 ? pages[idx - 1] : null,
    next: idx >= 0 && idx < pages.length - 1 ? pages[idx + 1] : null,
  };
}
