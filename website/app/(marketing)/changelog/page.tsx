import type { Metadata } from 'next';
import { ChangelogView } from '@/components/roadmap/RoadmapView';
import { changelog } from '@/lib/changelog';

export const metadata: Metadata = {
  alternates: { canonical: 'https://fieldcraft.squaredr.tech/changelog' },
  title: 'Changelog — FieldCraft',
  description:
    'Release history for FieldCraft: @squaredr/fieldcraft 2.0 and the 1.x packages. New features, engine improvements, and fixes.',
  openGraph: {
    title: 'Changelog — FieldCraft',
    description:
      'Release history for FieldCraft: @squaredr/fieldcraft 2.0 and the 1.x packages. New features, engine improvements, and fixes.',
    url: 'https://fieldcraft.squaredr.tech/changelog',
  },
};

export default function ChangelogPage() {
  return <ChangelogView entries={changelog} />;
}
