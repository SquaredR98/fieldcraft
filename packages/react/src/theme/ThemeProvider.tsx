import { createContext, useContext, useId, useMemo, useState } from "react";
import type { FormEngineTheme } from "@squaredr/fieldcraft";
import { themeToCssVars } from "./theme-to-css-vars";
import { DomIdContext } from "../hooks/useDomId";

const ThemeContext = createContext<FormEngineTheme>({});

export function useTheme(): FormEngineTheme {
  return useContext(ThemeContext);
}

const PortalContainerContext = createContext<HTMLElement | null>(null);

/**
 * Where dropdowns and popovers render: inside the themed element, so they
 * inherit the theme's colours. Portalled to the end of <body>, they fell
 * outside it and always drew in the default light colours.
 */
export function usePortalContainer(): HTMLElement | undefined {
  return useContext(PortalContainerContext) ?? undefined;
}

// One empty theme, so an unthemed form keeps the same value across renders.
const NO_THEME: FormEngineTheme = {};

export function FormEngineThemeProvider({
  theme,
  children,
}: {
  theme?: FormEngineTheme;
  children: React.ReactNode;
}) {
  const resolved = theme ?? NO_THEME;
  const cssVars = useMemo(() => themeToCssVars(resolved), [resolved]);
  const [container, setContainer] = useState<HTMLElement | null>(null);
  const domPrefix = `fc_${useId().replace(/[^a-zA-Z0-9]/g, "")}_`;

  return (
    <div ref={setContainer} style={cssVars} className="fc-root w-full">
      <ThemeContext.Provider value={resolved}>
        <PortalContainerContext.Provider value={container}>
          <DomIdContext.Provider value={domPrefix}>{children}</DomIdContext.Provider>
        </PortalContainerContext.Provider>
      </ThemeContext.Provider>
    </div>
  );
}
