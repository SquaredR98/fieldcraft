import { redirect } from "next/navigation";
import { getPlaygroundScenarios } from "@/lib/playground/scenarios";
import { scenarioHref } from "@/utils/playground/route";

export default function PlaygroundIndex() {
  redirect(scenarioHref(getPlaygroundScenarios()[0].id));
}
