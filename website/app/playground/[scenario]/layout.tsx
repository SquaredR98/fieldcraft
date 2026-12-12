import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { FlowProvider } from "@/components/playground/FlowProvider";
import { getPlaygroundScenario } from "@/lib/playground/scenarios";

type Props = { children: ReactNode; params: Promise<{ scenario: string }> };

// One engine per scenario, shared by Studio and Present, so switching keeps the answers.
export default async function ScenarioLayout({ children, params }: Props) {
  const { scenario: id } = await params;
  const scenario = getPlaygroundScenario(decodeURIComponent(id));
  if (!scenario) notFound();
  return <FlowProvider scenario={scenario}>{children}</FlowProvider>;
}
