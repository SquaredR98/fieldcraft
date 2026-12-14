import type { Question } from "@squaredr/fieldcraft";

export const optionLabels = (q: Question) => (q.options ?? []).map((o) => o.label);

export const letter = (i: number) => String.fromCharCode(65 + i);

// A plausible answer, for the review sketch.
export function sample(q: Question): string {
  const options = optionLabels(q);
  if (options.length > 0) {
    return options[0];
  }
  const byType: Record<string, string> = {
    number: "24,000",
    consent: "Agreed",
    long_text: "Ibuprofen, 200 mg",
  };
  return byType[q.type] ?? "Ada Lovelace";
}
