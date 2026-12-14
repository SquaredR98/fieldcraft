import { templateCount } from '@/lib/home/featured-templates';

export type ScopeLimit = { title: string; body: string };

/** What FieldCraft does not do, said plainly. Owner-approved wording, 2026-12-14. */
export const scopeLimits: ScopeLimit[] = [
  {
    title: 'React only',
    body: 'The core is framework-free by design and ships no UI, but React is the only renderer that exists today. Another framework means writing that layer yourself.',
  },
  {
    title: 'Schemas are code',
    body: `You write them in TypeScript or JSON, or start from one of the ${templateCount} templates.`,
  },
  {
    title: 'Three adapters, not an ecosystem',
    body: 'Postgres, Supabase and webhook are included. Anywhere else is a small adapter you write: the interface is one method, but it is still work.',
  },
  {
    title: '2.0 is new',
    body: 'One package replaces four. Moving from 1.x takes a migration; there is a guide.',
  },
  {
    title: 'One maintainer',
    body: "Issues are read and answered; timelines aren't promised. If you need a date, that's what a custom build is for.",
  },
];
