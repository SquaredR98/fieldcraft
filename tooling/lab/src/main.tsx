import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@squaredr/fieldcraft-react/styles.css";
import "./lab.css";
import { LabView } from "./LabView";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <LabView />
  </StrictMode>,
);
