import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { PlaygroundShell } from "@/components/playground/PlaygroundShell";
import { docsPreviewEnabled } from "@/lib/docs-preview";

export const metadata = { title: "Playground", robots: { index: false, follow: false } };

export default function Layout({ children }: { children: ReactNode }) {
  if (!docsPreviewEnabled) notFound();
  return <PlaygroundShell>{children}</PlaygroundShell>;
}
