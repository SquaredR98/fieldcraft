import type { Metadata } from 'next';
import { ChangelogView } from '@/components/roadmap/RoadmapView';
import { changelog } from '@/lib/changelog';

export const metadata: Metadata = {
  alternates: { canonical: 'https://fieldcraft.squaredr.tech/changelog' },
  title: 'Changelog — FieldCraft',
  description:
    'Release history for @squaredr/fieldcraft, from 2.0: new features, engine improvements and fixes.',
  openGraph: {
    title: 'Changelog — FieldCraft',
    description:
      'Release history for @squaredr/fieldcraft, from 2.0: new features, engine improvements and fixes.',
    url: 'https://fieldcraft.squaredr.tech/changelog',
  },
};

export default function ChangelogPage() {
  return <ChangelogView entries={changelog} />;
}
