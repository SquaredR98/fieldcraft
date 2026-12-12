import type { FormEngineTheme } from "@squaredr/fieldcraft";


const light: FormEngineTheme = {
  colors: {
    primary: "#1F6B6E",
    primaryForeground: "#FFFFFF",
    error: "#B04A3C",
    errorForeground: "#FFFFFF",
    warning: "#C98A2E",
    success: "#1F6B6E",
    surface: "#FFFFFF",
    background: "#F4F7F8",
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

const dark: FormEngineTheme = {
  ...light,
  colors: {
    primary: "#63BDB4",
    primaryForeground: "#0F1A1F",
    error: "#E08072",
    errorForeground: "#0F1A1F",
    warning: "#E0A94F",
    success: "#63BDB4",
    surface: "#16242A",
    background: "#0F1A1F",
    text: "#E8EFF1",
    textMuted: "#8CA1A9",
    textDisabled: "#4A5C64",
    border: "#2A3B42",
    borderFocus: "#63BDB4",
    inputBackground: "#16242A",
  },
};

export type Scheme = "light" | "dark";

export const playgroundThemes: Record<Scheme, FormEngineTheme> = { light, dark };
