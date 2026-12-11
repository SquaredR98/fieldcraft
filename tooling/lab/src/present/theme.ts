import type { FormEngineTheme } from "@squaredr/fieldcraft-core";

// Copied from website/lib/drafting-teal-theme.ts (light), so recordings match
// the site. Present mode scales the whole renderer with CSS zoom rather than
// changing its type sizes, so recordings show the product's real proportions.
export const presentTheme: FormEngineTheme = {
  colors: {
    primary: "#1F6B6E",
    primaryForeground: "#FFFFFF",
    error: "#B04A3C",
    errorForeground: "#FFFFFF",
    warning: "#C98A2E",
    success: "#1F6B6E",
    surface: "#FFFFFF",
    background: "#FFFFFF",
    text: "#12222A",
    textMuted: "#6A7B85",
    textDisabled: "#A8B5BC",
    border: "#DCE4E8",
    borderFocus: "#1F6B6E",
    inputBackground: "#FFFFFF",
  },
  typography: {
    fontFamily: "'IBM Plex Sans', system-ui, sans-serif",
    scale: "comfortable",
    questionSize: "0.8125rem",
    labelSize: "0.8125rem",
    helpTextSize: "0.75rem",
    bodySize: "0.875rem",
  },
  shape: {
    radius: "lg",
    inputRadius: "10px",
    buttonRadius: "10px",
    cardRadius: "14px",
  },
  spacing: {
    base: 16,
    sectionGap: 24,
    fieldGap: 20,
    inputPaddingX: 12,
    inputPaddingY: 10,
  },
  layout: {
    maxWidth: "100%",
    alignment: "left",
    progressPosition: "top",
    sectionLayout: "flat",
  },
};
