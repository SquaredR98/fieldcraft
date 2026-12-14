"use client";

import { useState } from "react";
import { FormDialog, FormRenderer, useEngine } from "@squaredr/fieldcraft/react";
import { usePlaygroundShell } from "@/hooks/playground/usePlaygroundShell";
import { playgroundThemes } from "@/lib/playground/theme";
import { LAYOUTS } from "@/lib/playground/layout-catalog";
import "./styles.css";

const schema = LAYOUTS.find((l) => l.id === "dialog")!.useCases[0].schema;

/** Opens the dialog layout in FieldCraft's own FormDialog: as a modal, or a drawer. */
export function DialogCheckView() {
  const { scheme } = usePlaygroundShell();
  const [side, setSide] = useState<"center" | "right" | null>(null);
  // Inside the playground, where its theme variables are scoped.
  const [host, setHost] = useState<HTMLDivElement | null>(null);
  const engine = useEngine(schema, { telemetry: false });
  return (
    <div className="fc-pg-dlgcheck" ref={setHost}>
      <button type="button" className="fc-pg-dlgcheck__open" onClick={() => setSide("center")}>
        Open as a modal
      </button>
      <button type="button" className="fc-pg-dlgcheck__open" onClick={() => setSide("right")}>
        Open as a drawer
      </button>
      <FormDialog
        open={side !== null}
        onOpenChange={(open) => !open && setSide(null)}
        side={side ?? "center"}
        title={schema.title}
        container={host}
      >
        <FormRenderer engine={engine} theme={playgroundThemes[scheme]} layout="dialog" />
      </FormDialog>
    </div>
  );
}
