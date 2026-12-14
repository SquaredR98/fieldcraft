import { BuildSection } from '@/components/home/BuildSection';
import { ControlSection } from '@/components/home/ControlSection';
import { DataSection } from '@/components/home/DataSection';
import { DetailsSection } from '@/components/home/DetailsSection';
import { Hero } from '@/components/home/Hero';
import { RevealItems } from '@/components/shared/RevealItems';
import { ScopeSection } from '@/components/home/ScopeSection';
import { SpecSection } from '@/components/home/SpecSection';
import { StatusSection, type LatestRelease } from '@/components/home/StatusSection';
import { TemplatesSection } from '@/components/home/TemplatesSection';

// The 2.0 homepage, built one section at a time with the owner's review.
export function HomeView({ release }: { release: LatestRelease }) {
  return (
    <>
      <Hero />
      <DataSection />
      <ControlSection />
      <TemplatesSection />
      <DetailsSection />
      <ScopeSection />
      <BuildSection />
      <SpecSection />
      <StatusSection release={release} />
      <RevealItems />
    </>
  );
}
