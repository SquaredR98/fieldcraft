import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/space-grotesk/600.css";
import "@fontsource/ibm-plex-sans/400.css";
import "@fontsource/ibm-plex-sans/500.css";
import "@fontsource/ibm-plex-mono/400.css";
import "@squaredr/fieldcraft/react/styles.css";
import "./lab.css";
import "./app.css";
import "./present/present.css";
import "./layouts/layouts.css";
import { LabView } from "./LabView";
import { LayoutsView } from "./layouts/LayoutsView";
import { PresentView } from "./present/PresentView";
import { resolvePresent } from "./present/settings";

const present = resolvePresent(window.location.search);

function Page() {
  if (window.location.pathname.replace(/\/+$/, "").endsWith("/layouts")) {
    return <LayoutsView />;
  }
  return present ? <PresentView settings={present} /> : <LabView />;
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Page />
  </StrictMode>,
);
