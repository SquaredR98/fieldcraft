'use client';

import { useEffect } from 'react';

const STAGGER_MS = 80;
const MAX_STAGGER = 5;
const SETTLE_MS = 620; // the 560ms transition, and a little air

/**
 * Fades `[data-arrive]` items in as they reach the viewport, one by one within
 * their group. Progressive: nothing is hidden until this runs, items already
 * on screen show at once, and reduced motion skips it entirely.
 */
export function useRevealItems() {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const items = [...document.querySelectorAll<HTMLElement>('[data-arrive]')];

    const timers: number[] = [];
    // Once an item has arrived its reveal attributes go, so its own transitions (hover) apply again.
    const settle = (item: HTMLElement) => {
      item.removeAttribute('data-arrive');
      item.removeAttribute('data-arrived');
      item.style.removeProperty('--arrive-delay');
    };
    const show = (item: HTMLElement, delay: number) => {
      item.dataset.arrived = '';
      timers.push(window.setTimeout(() => settle(item), delay + SETTLE_MS));
    };

    const waiting: HTMLElement[] = [];
    for (const item of items) {
      if (item.getBoundingClientRect().top < window.innerHeight) {
        settle(item);
        continue;
      }
      const group = [...(item.parentElement?.children ?? [])].filter((el) => el.hasAttribute('data-arrive'));
      const delay = Math.min(group.indexOf(item), MAX_STAGGER) * STAGGER_MS;
      item.style.setProperty('--arrive-delay', `${delay}ms`);
      waiting.push(item);
    }
    document.documentElement.classList.add('fc-arrive-ready');

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const item = entry.target as HTMLElement;
          show(item, parseInt(item.style.getPropertyValue('--arrive-delay'), 10) || 0);
          observer.unobserve(item);
        }
      },
      { rootMargin: '0px 0px -8% 0px' },
    );
    for (const item of waiting) observer.observe(item);

    return () => {
      observer.disconnect();
      timers.forEach(clearTimeout);
      document.documentElement.classList.remove('fc-arrive-ready');
    };
  }, []);
}
