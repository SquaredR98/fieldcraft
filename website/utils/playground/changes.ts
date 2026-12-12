import type { FormEngineSchema, FormState } from "@squaredr/fieldcraft";
import { modeOf } from "@/utils/playground/path-model";


export type ChangeKind = "value" | "path" | "step" | "check" | "submit";

export type Change = {
  kind: ChangeKind;
  key: string;
  call: string;
  note: string;
  plain: string;
  byEngine?: boolean;
};

type Question = FormEngineSchema["sections"][number]["questions"][number];

function questionsById(schema: FormEngineSchema): Map<string, Question> {
  return new Map(schema.sections.flatMap((s) => s.questions.map((q) => [q.id, q] as const)));
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const isEmpty = (v: unknown) =>
  v === undefined || v === null || v === "" || (Array.isArray(v) && v.length === 0);

function values(prev: FormState, next: FormState, questions: Map<string, Question>): Change[] {
  const ids = new Set([...Object.keys(prev.values), ...Object.keys(next.values)]);
  return [...ids]
    .filter((id) => !same(prev.values[id], next.values[id]))
    .map((id) => {
      const question = questions.get(id);
      const label = question?.label || id;
      const value = JSON.stringify(next.values[id] ?? null);
      if (question?.type === "calculated") {
        return {
          kind: "value",
          key: `value:${id}`,
          call: `calculate("${id}") = ${value}`,
          note: label,
          plain: "",
          byEngine: true,
        };
      }
      return {
        kind: "value",
        key: `value:${id}`,
        call: `setValue("${id}", ${value})`,
        note: label,
        plain: `Answered “${label}”.`,
      };
    });
}

function path(prev: FormState, next: FormState, schema: FormEngineSchema): Change[] {
  const title = (id: string) => schema.sections.find((s) => s.id === id)?.title ?? id;
  const joined = next.visibleSectionIds.filter((id) => !prev.visibleSectionIds.includes(id));
  const left = prev.visibleSectionIds.filter((id) => !next.visibleSectionIds.includes(id));
  return [
    ...joined.map((id) => ({
      kind: "path" as const,
      key: `path:${id}`,
      call: `showIf("${id}") → shown`,
      note: `“${title(id)}” joined the path`,
      plain: `“${title(id)}” joined the path.`,
      byEngine: true,
    })),
    ...left.map((id) => ({
      kind: "path" as const,
      key: `path:${id}`,
      call: `showIf("${id}") → hidden`,
      note: `“${title(id)}” left the path`,
      plain: `“${title(id)}” left the path. Its answers are kept, but they won't be sent.`,
      byEngine: true,
    })),
  ];
}

function step(
  prev: FormState,
  next: FormState,
  schema: FormEngineSchema,
  questions: Map<string, Question>,
): Change[] {
  const mode = modeOf(schema);
  if (mode === "classic") {
    return [];
  }
  const conversational = mode === "conversational";
  const from = conversational ? prev.currentQuestionId : prev.currentSectionId;
  const to = conversational ? next.currentQuestionId : next.currentSectionId;
  if (from === to) {
    return [];
  }
  const name = (id: string) =>
    conversational
      ? questions.get(id)?.label || id
      : (schema.sections.find((s) => s.id === id)?.title ?? id);
  const unit = conversational ? "Question" : "Section";
  const moved = next.footprintIndex - prev.footprintIndex;
  const note = `${name(from)} → ${name(to)}`;
  if (moved === 1) {
    return [
      { kind: "step", key: "step", call: `next${unit}()`, note, plain: `Moved on to “${name(to)}”.` },
    ];
  }
  if (moved === -1) {
    return [
      {
        kind: "step",
        key: "step",
        call: `prev${unit}()`,
        note,
        plain: `Went back to “${name(to)}”. Your answers stay where you left them.`,
      },
    ];
  }
  return [
    { kind: "step", key: "step", call: `goToStep("${to}")`, note, plain: `Jumped to “${name(to)}”.` },
  ];
}

function checks(prev: FormState, next: FormState, questions: Map<string, Question>): Change[] {
  return Object.entries(next.errors)
    .filter(([id, errors]) => errors.length > 0 && !(prev.errors[id]?.length > 0))
    .map(([id, errors]) => {
      const label = questions.get(id)?.label || id;
      return {
        kind: "check" as const,
        key: `check:${id}`,
        call: `validate("${id}")`,
        note: `“${label}” needs fixing`,
        plain: isEmpty(next.values[id])
          ? `“${label}” needs an answer before you can go on.`
          : `“${label}”: ${errors[0]}`,
      };
    });
}

function submit(prev: FormState, next: FormState): Change[] {
  if (!prev.isSubmitted && next.isSubmitted) {
    return [
      {
        kind: "submit",
        key: "submit",
        call: "submit()",
        note: "Submitted",
        plain: "Sent. Nothing from a step you left went with it.",
      },
    ];
  }
  if (next.submitError && next.submitError !== prev.submitError) {
    return [
      {
        kind: "submit",
        key: "submit",
        call: "submit()",
        note: `Failed: ${next.submitError}`,
        plain: `It couldn't be sent: ${next.submitError}`,
      },
    ];
  }
  return [];
}

export function describeChange(
  schema: FormEngineSchema,
  prev: FormState,
  next: FormState,
): Change[] {
  if (prev === next) {
    return [];
  }
  const questions = questionsById(schema);
  const moved = step(prev, next, schema, questions);
  return [
    ...values(prev, next, questions),
    ...path(prev, next, schema),
    ...moved,
    // Only a blocked step reports its checks.
    ...(moved.length === 0 ? checks(prev, next, questions) : []),
    ...submit(prev, next),
  ];
}
