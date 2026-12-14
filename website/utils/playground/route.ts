import type { View } from "@/lib/playground/stage";

export const PLAYGROUND = "/playground";

export function readPlaygroundPath(pathname: string | null): { view: View; scenario?: string } {
  const parts = (pathname ?? "").split("/").filter(Boolean).slice(1).map(decodeURIComponent);
  if (parts[0] === "layouts") return { view: "layouts" };
  if (!parts[0]) return { view: "studio" };
  return { view: parts[1] === "present" ? "present" : "studio", scenario: parts[0] };
}

export function playgroundHref(view: View, scenario?: string): string {
  if (view === "layouts") return `${PLAYGROUND}/layouts`;
  if (!scenario) return PLAYGROUND;
  const base = `${PLAYGROUND}/${encodeURIComponent(scenario)}`;
  return view === "present" ? `${base}/present` : base;
}

export const scenarioHref = (id: string) => playgroundHref("studio", id);

export const layoutHref = (layoutId: string, caseId?: string) =>
  `${PLAYGROUND}/layouts/${encodeURIComponent(layoutId)}${caseId ? `/${encodeURIComponent(caseId)}` : ""}`;
