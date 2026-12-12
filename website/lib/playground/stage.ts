export type Device = "desktop" | "tablet" | "phone";
export type StageLayout = "card" | "spread";
export type Stage = { device: Device; layout: StageLayout };
export type View = "studio" | "present" | "layouts";

export const DEVICES: { id: Device; label: string }[] = [
  { id: "desktop", label: "Desktop" },
  { id: "tablet", label: "Tablet" },
  { id: "phone", label: "Phone" },
];

export const STAGE_LAYOUTS: { id: StageLayout; label: string }[] = [
  { id: "card", label: "Card" },
  { id: "spread", label: "Spread" },
];

export const DEFAULT_STAGE: Stage = { device: "desktop", layout: "card" };

// Outer size of each device, bezel included. Desktop has none: its window fills the canvas.
export const DEVICE_SIZES: Record<Device, { width: number; height: number }> = {
  desktop: { width: 0, height: 0 },
  tablet: { width: 792, height: 1048 },
  phone: { width: 414, height: 868 },
};
