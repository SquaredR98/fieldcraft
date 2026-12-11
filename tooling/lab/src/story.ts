import type { FormEngineSchema, FormState } from "@squaredr/fieldcraft-core";
import type { Step } from "@squaredr/fieldcraft-scenarios";

// Turns a scenario step and the engine's state into words and a map, so the
// Lab can show what is happening instead of printing JSON.

type Section = FormEngineSchema["sections"][number];
type Condition = NonNullable<Section["showIf"]>;

export type Mode = "conversational" | "stepped" | "classic";
/** `abandoned`: visited earlier, then left off the path when an answer changed the route. */
export type PlaceStatus = "current" | "visited" | "ahead" | "abandoned" | "not-taken" | "hidden";

export type TrailEntry = { id: string; label: string; status: "behind" | "current" | "ahead" };
export type Exit = { when: string; target: string; taken: boolean };
export type MapQuestion = {
  id: string;
  label: string;
  /** Display-only content (info blocks, images…), never a step. */
  display: boolean;
  status: PlaceStatus;
  /** 1-based positions on the path; a revisited step has several. */
  steps: number[];
};
export type MapSection = {
  id: string;
  title: string;
  status: PlaceStatus;
  steps: number[];
  exits: Exit[];
  questions: MapQuestion[];
};
export type PathModel = { mode: Mode; trail: TrailEntry[]; sections: MapSection[] };

const DISPLAY_TYPES = new Set([
  "section_header",
  "info_block",
  "page_break",
  "welcome-screen",
  "thank-you-screen",
  "rich-text",
  "image",
  "video",
  "divider",
  "spacer",
]);

const OPERATORS: Record<string, string> = {
  eq: "=",
  neq: "≠",
  gt: ">",
  gte: "≥",
  lt: "<",
  lte: "≤",
  in: "is one of",
  notIn: "is not one of",
};

const UNARY: Record<string, string> = {
  exists: "is answered",
  isNotEmpty: "is answered",
  notExists: "is empty",
  isEmpty: "is empty",
};

export function modeOf(schema: FormEngineSchema): Mode {
  const mode = schema.settings?.displayMode;
  return mode === "conversational" || mode === "classic" ? mode : "stepped";
}

function questionOf(schema: FormEngineSchema, id: string) {
  for (const section of schema.sections) {
    const question = section.questions.find((q) => q.id === id);
    if (question) {
      return { question, section };
    }
  }
  return undefined;
}

const titleOf = (schema: FormEngineSchema, id: string) =>
  schema.sections.find((s) => s.id === id)?.title ?? id;

const labelOf = (schema: FormEngineSchema, id: string) =>
  questionOf(schema, id)?.question.label || id;

/** One scenario step, as the respondent would do it. */
export function describeAction(step: Step, schema: FormEngineSchema): string {
  switch (step.do) {
    case "setValue":
      return `Answer “${labelOf(schema, step.field)}” with ${JSON.stringify(step.value)}`;
    case "nextQuestion":
    case "nextSection":
      return "Press Next";
    case "prevQuestion":
    case "prevSection":
      return "Press Back";
    case "saveDraft":
      return "Save a draft and leave";
    case "resumeDraft":
      return "Come back and resume the draft";
    case "goToStep": {
      const name = questionOf(schema, step.step)
        ? labelOf(schema, step.step)
        : titleOf(schema, step.step);
      return `Open a link to “${name}”`;
    }
    default:
      return `Jump straight to “${titleOf(schema, step.section)}”`;
  }
}

/** A showIf or jump condition, in words: `tier = "enterprise"`. */
export function describeCondition(condition: Condition): string {
  if (condition.conditions && condition.conditions.length > 0) {
    const joiner = condition.combine === "OR" ? " or " : " and ";
    return condition.conditions
      .map((c) => (c.conditions?.length ? `(${describeCondition(c)})` : describeCondition(c)))
      .join(joiner);
  }
  const field = condition.field ?? "?";
  const operator = condition.operator ?? "eq";
  if (UNARY[operator]) {
    return `${field} ${UNARY[operator]}`;
  }
  return `${field} ${OPERATORS[operator] ?? operator} ${JSON.stringify(condition.value)}`;
}

/** Where the respondent is: a section in stepped mode, a question in conversational mode. */
export function whereNow(schema: FormEngineSchema, state: FormState): string {
  if (modeOf(schema) === "conversational") {
    const found = questionOf(schema, state.currentQuestionId);
    return found ? `“${labelOf(schema, found.question.id)}” in ${found.section.title}` : "nowhere";
  }
  return `“${titleOf(schema, state.currentSectionId)}”`;
}

/** The sections along the path, in order, with repeats of the same section collapsed. */
function sectionPath(schema: FormEngineSchema, state: FormState, mode: Mode): string[] {
  const ids =
    mode === "conversational"
      ? state.footprint.map((id) => questionOf(schema, id)?.section.id ?? id)
      : [...state.footprint];
  return ids.filter((id, i) => i === 0 || ids[i - 1] !== id);
}

function exitsOf(schema: FormEngineSchema, index: number, path: string[]): Exit[] {
  const section = schema.sections[index];
  const next = schema.sections[index + 1];
  const went = new Set(
    path.flatMap((id, i) => (id === section.id && path[i + 1] ? [path[i + 1]] : [])),
  );
  const rules = section.onExit?.rules ?? [];
  const exits: Exit[] = rules.map((rule) => ({
    when: `if ${describeCondition(rule.condition)}`,
    target: titleOf(schema, rule.jumpTo),
    taken: went.has(rule.jumpTo),
  }));
  const fallback = section.onExit?.default ?? next?.id;
  const ruleTargets = new Set(rules.map((r) => r.jumpTo));
  exits.push({
    when: rules.length > 0 ? "otherwise" : "then",
    target: fallback ? titleOf(schema, fallback) : "end of form",
    taken: [...went].some((id) => !ruleTargets.has(id)),
  });
  return exits;
}

function placeStatus(steps: number[], cursor: number, current: boolean): PlaceStatus {
  if (current) {
    return "current";
  }
  if (steps.some((n) => n - 1 <= cursor)) {
    return "visited";
  }
  return steps.length > 0 ? "ahead" : "not-taken";
}

/** Hidden wins; then a section visited before but now off the path is abandoned. */
function sectionStatus(id: string, state: FormState, onPath: PlaceStatus): PlaceStatus {
  if (!state.visibleSectionIds.includes(id)) {
    return "hidden";
  }
  if (onPath === "not-taken" && state.visitedSectionIds.includes(id)) {
    return "abandoned";
  }
  return onPath;
}

const positions = (path: readonly string[], id: string) =>
  path.flatMap((entry, i) => (entry === id ? [i + 1] : []));

function questionsOf(
  section: Section,
  state: FormState,
  conversational: boolean,
  isVisible: (id: string) => boolean,
): MapQuestion[] {
  return section.questions.map((q) => {
    const steps = conversational ? positions(state.footprint, q.id) : [];
    const current = conversational && q.id === state.currentQuestionId;
    const status = placeStatus(steps, state.footprintIndex, current);
    return {
      id: q.id,
      label: q.label || q.id,
      display: DISPLAY_TYPES.has(q.type),
      status: isVisible(q.id) ? status : "hidden",
      steps,
    };
  });
}

function trailStatus(i: number, cursor: number): TrailEntry["status"] {
  if (i === cursor) {
    return "current";
  }
  return i < cursor ? "behind" : "ahead";
}

/** The form's map, with the respondent's path drawn on it. */
export function pathModel(
  schema: FormEngineSchema,
  state: FormState,
  isVisible: (id: string) => boolean,
): PathModel {
  const mode = modeOf(schema);
  const conversational = mode === "conversational";
  const path = sectionPath(schema, state, mode);
  const trail: TrailEntry[] = state.footprint.map((id, i) => {
    const status = trailStatus(i, state.footprintIndex);
    return { id, label: conversational ? labelOf(schema, id) : titleOf(schema, id), status };
  });

  const sections = schema.sections.map((section, index) => {
    const questions = questionsOf(section, state, conversational, isVisible);
    const steps = conversational ? [] : positions(state.footprint, section.id);
    const onPath = conversational ? questions.flatMap((q) => q.steps) : steps;
    const current = mode !== "classic" && section.id === state.currentSectionId;
    const status = sectionStatus(
      section.id,
      state,
      placeStatus(onPath, state.footprintIndex, current),
    );
    return {
      id: section.id,
      title: section.title,
      status,
      steps,
      exits: exitsOf(schema, index, path),
      questions,
    };
  });
  return { mode, trail, sections };
}
