'use client';

import { useRevealItems } from '@/hooks/site/useRevealItems';
import './styles.css';

/** Mount once on a page whose items carry `data-arrive`; draws nothing. */
export function RevealItems() {
  useRevealItems();
  return null;
}
