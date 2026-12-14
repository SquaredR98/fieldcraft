import type { LogEntry } from "@/hooks/playground/useFlow";

export function captionOf(log: LogEntry[]): LogEntry | undefined {
  const latest = log[0]?.batch;
  const rank: LogEntry["kind"][] = ["submit", "path", "step", "check", "value"];
  const batch = log.filter((e) => e.batch === latest && e.plain);
  return rank.map((k) => batch.find((e) => e.kind === k)).find(Boolean);
}
