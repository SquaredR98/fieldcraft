import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { PlaygroundShell } from "@/components/playground/PlaygroundShell";
import { v2Live } from "@/lib/v2-release";

export const metadata = {
  title: "Playground",
  description:
    "Run FieldCraft 2.0 forms live: switch layouts, devices and themes, and see the schema behind them.",
};

export default function Layout({ children }: { children: ReactNode }) {
  // Public with 2.0 (it runs 2.0); the dev-only check pages gate themselves.
  if (!v2Live) notFound();
  return <PlaygroundShell>{children}</PlaygroundShell>;
}
