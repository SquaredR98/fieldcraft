import type { FormEngineSchema } from "@squaredr/fieldcraft";

type Condition = { field?: string; conditions?: Condition[] };

function fieldsOf(condition: Condition): string[] {
  return [
    ...(condition.field ? [condition.field] : []),
    ...(condition.conditions ?? []).flatMap(fieldsOf),
  ];
}

const unanswered = (v: unknown) =>
  v === undefined || v === null || v === "" || (Array.isArray(v) && v.length === 0);

// A hidden step whose condition reads only unanswered fields is waiting, not ruled out.
export function waitingOnAnswer(
  schema: FormEngineSchema,
  sectionId: string,
  values: Record<string, unknown>,
): boolean {
  const showIf = schema.sections.find((s) => s.id === sectionId)?.showIf as Condition | undefined;
  if (!showIf) return false;
  const fields = fieldsOf(showIf);
  return fields.length > 0 && fields.every((id) => unanswered(values[id]));
}
