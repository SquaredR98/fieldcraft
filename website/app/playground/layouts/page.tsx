import { redirect } from "next/navigation";
import { LAYOUTS } from "@/lib/playground/layout-catalog";
import { layoutHref } from "@/utils/playground/route";

export default function LayoutsIndex() {
  const first = LAYOUTS[0];
  redirect(layoutHref(first.id, first.useCases[0].id));
}
