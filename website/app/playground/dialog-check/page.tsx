import { notFound } from "next/navigation";
import { docsPreviewEnabled } from "@/lib/docs-preview";
import { DialogCheckView } from "@/components/playground/DialogCheckView";

export default function DialogCheckPage() {
  // A development check, never public.
  if (!docsPreviewEnabled) notFound();
  return <DialogCheckView />;
}
