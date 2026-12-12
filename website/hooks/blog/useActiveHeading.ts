'use client';

import { useEffect, useState } from 'react';

interface Heading {
  id: string;
  text: string;
}

/*
 * Which heading is currently in view.
 *
 * Extracted from TableOfContents so the desktop sidebar and the mobile
 * disclosure track the same heading from one observer each rather than
 * drifting apart — the mobile control shows the active heading as its
 * label, so it needs exactly what the sidebar highlights.
 */
export function useActiveHeading(headings: Heading[]): string {
  const [activeId, setActiveId] = useState<string>('');

  useEffect(() => {
    if (headings.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveId(entry.target.id);
          }
        }
      },
      /* Top margin matches --fc-nav-space (5.25rem = 84px), the
         clearance the floating header needs. It was -66px, measured
         against the old welded bar, so a heading counted as "active"
         while still behind the nav. */
      { rootMargin: '-84px 0px -80% 0px' }
    );

    for (const heading of headings) {
      const el = document.getElementById(heading.id);
      if (el) observer.observe(el);
    }

    return () => observer.disconnect();
  }, [headings]);

  return activeId;
}

export type { Heading };
