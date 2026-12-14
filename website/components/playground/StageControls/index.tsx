"use client";

import {
  AppWindow,
  Columns3,
  Focus,
  ListChecks,
  Monitor,
  PanelLeft,
  PanelRightOpen,
  SquareDashed,
  RotateCcw,
  Rows3,
  Smartphone,
  Tablet,
} from "lucide-react";
import {
  DEVICES,
  STAGE_LAYOUTS,
  type Device,
  type Stage,
  type StageLayout,
} from "@/lib/playground/stage";
import { Segmented } from "../Segmented";
import "./styles.css";

type Props = {
  stage: Stage;
  onStage: (stage: Stage) => void;
  onRestart: () => void;
  showLayout?: boolean;
  /** Phones preview as a phone only, so the device picker goes. */
  showDevice?: boolean;
};

const DEVICE_ICONS = { desktop: Monitor, tablet: Tablet, phone: Smartphone } satisfies Record<
  Device,
  unknown
>;
const LAYOUT_ICONS = {
  card: Rows3,
  spread: Columns3,
  "app-shell": AppWindow,
  focus: Focus,
  split: PanelLeft,
  stepper: ListChecks,
  embed: SquareDashed,
  dialog: PanelRightOpen,
} satisfies Record<StageLayout, unknown>;

export function StageControls({ stage, onStage, onRestart, showLayout = true, showDevice = true }: Props) {
  return (
    <div className="fc-pg-controls">
      {showDevice && (
        <Segmented
          label="Device"
          options={DEVICES.map((d) => ({ ...d, icon: DEVICE_ICONS[d.id] }))}
          value={stage.device}
          onPick={(device) => onStage({ ...stage, device })}
        />
      )}
      {showLayout && (
        <Segmented
          label="Layout"
          options={STAGE_LAYOUTS.map((l) => ({ ...l, icon: LAYOUT_ICONS[l.id] }))}
          value={stage.layout}
          onPick={(layout) => onStage({ ...stage, layout })}
        />
      )}
      <button
        type="button"
        className="fc-pg-icon-btn"
        aria-label="Restart"
        title="Restart"
        onClick={onRestart}
      >
        <RotateCcw size={16} strokeWidth={1.75} aria-hidden="true" />
      </button>
    </div>
  );
}
