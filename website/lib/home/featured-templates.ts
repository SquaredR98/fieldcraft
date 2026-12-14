import { allTemplates, type Template } from '@squaredr/fieldcraft/templates';

const FEATURED = [
  'contact-form',
  'job-application',
  'nps-survey',
  'event-registration',
  'expense-report',
  'bug-report',
];

export const featuredTemplates: Template[] = FEATURED.map((id) =>
  allTemplates.find((t) => t.meta.id === id),
).filter((t): t is Template => t !== undefined);

/** Counted from the package, never typed in (workspace Rule 1). */
export const templateCount = allTemplates.length;
