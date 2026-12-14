import type { FormEngineTheme } from '@squaredr/fieldcraft';
import type { SiteScheme } from '@/hooks/site/useSiteScheme';

type Palette = {
  primary: string;
  onPrimary: string;
  background: string;
  surface: string;
  input: string;
  text: string;
  muted: string;
  border: string;
  error: string;
};

type Brand = {
  font: string;
  radius: NonNullable<FormEngineTheme['shape']>['radius'];
  light: Palette;
  dark: Palette;
};

function toTheme(brand: Brand, p: Palette): FormEngineTheme {
  return {
    colors: {
      primary: p.primary,
      primaryForeground: p.onPrimary,
      error: p.error,
      errorForeground: '#FFFFFF',
      success: p.primary,
      warning: '#D97706',
      surface: p.surface,
      background: p.background,
      text: p.text,
      textMuted: p.muted,
      border: p.border,
      borderFocus: p.primary,
      inputBackground: p.input,
    },
    typography: { fontFamily: brand.font, scale: 'comfortable' },
    shape: { radius: brand.radius },
  };
}

const brands = {
  clinic: {
    font: 'var(--font-body), system-ui, sans-serif',
    radius: 'none',
    light: {
      primary: '#0E7490', onPrimary: '#FFFFFF', background: '#FFFFFF', surface: '#FFFFFF',
      input: '#FFFFFF', text: '#0B2530', muted: '#5B7380', border: '#CFDDE3', error: '#B42318',
    },
    dark: {
      primary: '#38BDD8', onPrimary: '#04212A', background: '#0B1E26', surface: '#0F2630',
      input: '#0F2630', text: '#E2F1F5', muted: '#8FAAB4', border: '#24414D', error: '#F97066',
    },
  },
  studio: {
    font: 'var(--font-display), system-ui, sans-serif',
    radius: 'lg',
    light: {
      primary: '#5B4BDB', onPrimary: '#FFFFFF', background: '#FBFAFF', surface: '#F1EEFF',
      input: '#FFFFFF', text: '#1D1640', muted: '#6B6590', border: '#DCD6F7', error: '#C0362C',
    },
    dark: {
      primary: '#9B8CFF', onPrimary: '#16102F', background: '#141026', surface: '#1D1836',
      input: '#1D1836', text: '#ECE9FF', muted: '#A39DC7', border: '#352E5C', error: '#FF8A7A',
    },
  },
  bank: {
    font: "Georgia, 'Times New Roman', serif",
    radius: 'sm',
    light: {
      primary: '#1E3A8A', onPrimary: '#FFFFFF', background: '#FFFFFF', surface: '#F5F7FB',
      input: '#FFFFFF', text: '#111A33', muted: '#5D6782', border: '#D5DBE8', error: '#B42318',
    },
    dark: {
      primary: '#8FB1FF', onPrimary: '#0C1530', background: '#0E1424', surface: '#141C30',
      input: '#141C30', text: '#E6ECFA', muted: '#94A0BC', border: '#2A3552', error: '#F97066',
    },
  },
  desk: {
    font: "system-ui, -apple-system, 'Segoe UI', sans-serif",
    radius: 'md',
    light: {
      primary: '#C2410C', onPrimary: '#FFFFFF', background: '#FFFFFF', surface: '#FAF8F5',
      input: '#FFFFFF', text: '#1F1A16', muted: '#6E655C', border: '#E4DED6', error: '#B42318',
    },
    dark: {
      primary: '#FB923C', onPrimary: '#2A1206', background: '#181412', surface: '#211B18',
      input: '#211B18', text: '#F3ECE6', muted: '#A99D93', border: '#3A312B', error: '#F97066',
    },
  },
} satisfies Record<string, Brand>;

export type HeroBrand = keyof typeof brands;

/** The preview's own design, in the site's light or dark mode. */
export function heroTheme(id: HeroBrand, scheme: SiteScheme): FormEngineTheme {
  const brand = brands[id];
  return toTheme(brand, brand[scheme]);
}
