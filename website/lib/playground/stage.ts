import type { LayoutName } from "@squaredr/fieldcraft/react";

export type Device = "desktop" | "tablet" | "phone";
// Every preset the renderer ships: a new one without a label here fails to compile.
export type StageLayout = LayoutName;
export type Stage = { device: Device; layout: StageLayout };
export type View = "studio" | "present" | "layouts";

export const DEVICES: { id: Device; label: string }[] = [
  { id: "desktop", label: "Desktop" },
  { id: "tablet", label: "Tablet" },
  { id: "phone", label: "Phone" },
];

const LAYOUT_LABELS: Record<StageLayout, string> = {
  card: "Card",
  spread: "Spread",
  "app-shell": "App shell",
  focus: "Focus",
  split: "Split",
  stepper: "Stepper",
  embed: "Embed",
  dialog: "Dialog",
};

export const STAGE_LAYOUTS = (Object.keys(LAYOUT_LABELS) as StageLayout[]).map((id) => ({
  id,
  label: LAYOUT_LABELS[id],
}));

export const DEFAULT_STAGE: Stage = { device: "desktop", layout: "card" };

// Outer size of each device, bezel included. Desktop has none: its window fills the canvas.
export const DEVICE_SIZES: Record<Device, { width: number; height: number }> = {
  desktop: { width: 0, height: 0 },
  tablet: { width: 792, height: 1048 },
  phone: { width: 414, height: 868 },
};
