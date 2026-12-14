import type { ConditionExpression } from "../types/conditions";
import type { CalculatedConfig } from "../types/question-types";
import type { FormEngineSchema, Question, Section } from "../types/schema";
import { extractFieldRefs } from "./calculated-resolver";
import { evaluate } from "./condition-evaluator";

/** Display types: never a step unless marked `step` (see isQuestionStep). */
export const STRUCTURAL_TYPES = new Set([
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

/** A condition is true, false, or "maybe": it reads a field that can still change on this step. */
type Maybe = boolean | "maybe";

type Walk = {
  schema: FormEngineSchema;
  values: Record<string, unknown>;
  /** Fields the respondent can still change before leaving the current step. */
  open: Set<string>;
  conversational: boolean;
  seen: Set<string>;
  out: string[];
};

export type Position = {
  values: Record<string, unknown>;
  currentQuestionId: string;
  currentSectionId: string;
};

function check(condition: ConditionExpression | undefined, walk: Walk): Maybe {
  if (!condition) {
    return true;
  }
  if (condition.conditions && condition.conditions.length > 0) {
    const results = condition.conditions.map((child) => check(child, walk));
    const decisive = condition.combine === "OR";
    if (results.includes(decisive)) {
      return decisive;
    }
    return results.includes("maybe") ? "maybe" : !decisive;
  }
  if (condition.field !== undefined && walk.open.has(condition.field)) {
    return "maybe";
  }
  return evaluate(condition, walk.values);
}

/** The step's own fields, plus every calculated field built (at any depth) from one. */
function openFields(schema: FormEngineSchema, stepFields: string[]): Set<string> {
  const open = new Set(stepFields);
  const calculated = schema.sections
    .flatMap((s) => s.questions)
    .filter((q) => q.type === "calculated")
    .map((q) => ({
      id: q.id,
      refs: extractFieldRefs((q.config as CalculatedConfig)?.expression ?? ""),
    }));
  let grew = true;
  while (grew) {
    grew = false;
    for (const calc of calculated) {
      if (!open.has(calc.id) && calc.refs.some((ref) => open.has(ref))) {
        open.add(calc.id);
        grew = true;
      }
    }
  }
  return open;
}

function add(walk: Walk, id: string): void {
  if (!walk.out.includes(id)) {
    walk.out.push(id);
  }
}

/** Whether a field type shows something instead of asking (welcome screen, info block, image…). */
export function isDisplayType(type: string): boolean {
  return STRUCTURAL_TYPES.has(type);
}

/**
 * Whether a field is a step in conversational mode: every question, and a
 * display field marked `step` (a welcome screen unless it says otherwise).
 */
export function isQuestionStep(question: Question): boolean {
  if (!STRUCTURAL_TYPES.has(question.type)) {
    return true;
  }
  return question.step ?? question.type === "welcome-screen";
}

/** Question steps in a section from `start`. True when one is certainly reached. */
function walkQuestions(section: Section, start: number, walk: Walk): boolean {
  for (const question of section.questions.slice(start)) {
    const shown = isQuestionStep(question) ? check(question.showIf, walk) : false;
    if (shown !== false) {
      add(walk, question.id);
    }
    if (shown === true) {
      return true;
    }
  }
  return false;
}

function enterSection(section: Section, walk: Walk): void {
  if (walk.seen.has(section.id)) {
    return;
  }
  walk.seen.add(section.id);
  if (!walk.conversational) {
    add(walk, section.id);
  } else if (!walkQuestions(section, 0, walk)) {
    exits(section, walk);
  }
}

/** Follow a possible move to `targetId`. True when it is certain, so nothing after it runs. */
function follow(taken: Maybe, targetId: string, walk: Walk): boolean {
  const target = walk.schema.sections.find((s) => s.id === targetId);
  const shown = target ? check(target.showIf, walk) : false;
  if (!target || taken === false || shown === false) {
    return false;
  }
  enterSection(target, walk);
  return taken === true && shown === true;
}

/** Mirrors resolveNextSectionId: jump rules in order, then the default, then the next section. */
function exits(section: Section, walk: Walk): void {
  for (const rule of section.onExit?.rules ?? []) {
    if (follow(check(rule.condition, walk), rule.jumpTo, walk)) {
      return;
    }
  }
  const fallback = section.onExit?.default;
  if (fallback && follow(true, fallback, walk)) {
    return;
  }
  const sections = walk.schema.sections;
  for (const next of sections.slice(sections.indexOf(section) + 1)) {
    if (follow(true, next.id, walk)) {
      return;
    }
  }
}

export function sectionOf(schema: FormEngineSchema, questionId: string): Section | undefined {
  return schema.sections.find((s) => s.questions.some((q) => q.id === questionId));
}

/**
 * The steps the current step can lead to: question ids in conversational
 * mode, section ids in stepped mode, none in classic mode (one page, no
 * steps). A prefetch hint — what is shown never depends on it. Conditions on
 * fields that can still change on this step count both ways; everything else
 * is decided by the current values.
 */
export function nextCandidates(schema: FormEngineSchema, position: Position): string[] {
  if (schema.settings?.displayMode === "classic") {
    return [];
  }
  const conversational = schema.settings?.displayMode === "conversational";
  const section = conversational
    ? sectionOf(schema, position.currentQuestionId)
    : schema.sections.find((s) => s.id === position.currentSectionId);
  if (!section) {
    return [];
  }
  const stepFields = conversational
    ? [position.currentQuestionId]
    : section.questions.map((q) => q.id);
  const walk: Walk = {
    schema,
    values: position.values,
    open: openFields(schema, stepFields),
    conversational,
    seen: new Set(),
    out: [],
  };
  const start = section.questions.findIndex((q) => q.id === position.currentQuestionId) + 1;
  if (!conversational || !walkQuestions(section, start, walk)) {
    exits(section, walk);
  }
  return walk.out;
}
