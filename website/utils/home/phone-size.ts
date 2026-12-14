import type { BoxSize } from '@/hooks/playground/useBoxSize';

/** A real-size phone as tall as the space it has, with a phone's proportions. */
export function phoneSize({ height }: BoxSize) {
  return { width: Math.round(Math.min(390, Math.max(320, height * 0.52))), height };
}

/** DeviceFrame sizes: the phone fills the height at real size. */
export const FILL_PHONE = { phone: phoneSize };
