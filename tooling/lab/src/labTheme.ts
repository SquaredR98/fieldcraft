import type { FormEngineTheme } from "@squaredr/fieldcraft-core";
import { presentTheme } from "./present/theme";
import type { Scheme } from "./useColorScheme";

// Colours copied from website/lib/drafting-teal-theme.ts (draftingTealDarkTheme),
// so the Lab's dark stage matches the site's dark mode.
const darkTheme: FormEngineTheme = {
  ...presentTheme,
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

export const labThemes: Record<Scheme, FormEngineTheme> = { light: presentTheme, dark: darkTheme };
