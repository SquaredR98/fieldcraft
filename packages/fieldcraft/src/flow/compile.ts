import type { FormEngineSchema, Question, Section } from "../types/schema";
import { validateSchema } from "../schema/schema-validator";
import type { ConditionExpression } from "../types/conditions";
import type { ValidationRule } from "../types/validation";
import { OP_CODES, RULE_CODES, TYPE_CODES } from "./codes";
import {
  COMBINE,
  CONFIG_RULES,
  FORMAT,
  FORMAT_FIELDS,
  MODE,
  OPTION_KEYS,
  QUESTION_CONTENT,
  QUESTION_LOGIC,
  RULE_META,
  RULE_PARAMS,
  SECTION_KEYS,
  SETTINGS_SPLIT,
  SEVERITY,
  SUBMIT_SPLIT,
  TEXT_FIELDS,
  VALIDATE_ON,
  lookup,
  splitBy,
  type ConfigRule,
} from "./encoding";
import type {
  CompileReport,
  Cond,
  ContentPack,
  Flag,
  FlowMap,
  FlowQuestion,
  FlowRule,
  FlowSection,
  OptionContent,
  QuestionContent,
  QuestionRuntime,
  RuntimePack,
  SectionContent,
} from "./types";

type Loose = Record<string, unknown>;
type Encoded = { fq: FlowQuestion; qc: QuestionContent; rt?: QuestionRuntime };

/** State shared across one compile: the id table and what it did not recognise. */
type Ctx = { k: string[]; ref: (id: string) => number; unclassified: string[] };

const isEmpty = (o: Loose): boolean => Object.keys(o).length === 0;

/** Own keys of `obj` that are not in `known` and not undefined. */
function extras(obj: Loose, known: Set<string>): Loose | undefined {
  const out: Loose = {};
  for (const key of Object.keys(obj)) {
    if (!known.has(key) && obj[key] !== undefined) {
      out[key] = obj[key];
    }
  }
  return isEmpty(out) ? undefined : out;
}

/** Keys of `obj` that are (include=true) or are not (false) in `keys`. */
function pick(obj: Loose, keys: readonly string[], include: boolean): Loose {
  const out: Loose = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value !== undefined && keys.includes(key) === include) {
      out[key] = value;
    }
  }
  return out;
}

/** The id table, filled in schema order first so indices are stable and readable. */
function createContext(schema: FormEngineSchema): Ctx {
  const k: string[] = [];
  const index = new Map<string, number>();
  const ref = (id: string): number => {
    let i = index.get(id);
    if (i === undefined) {
      i = k.length;
      k.push(id);
      index.set(id, i);
    }
    return i;
  };
  for (const section of schema.sections) {
    ref(section.id);
    for (const question of section.questions) {
      ref(question.id);
    }
  }
  return { k, ref, unclassified: [] };
}

// ── Conditions, flags and rules ──

function encodeCond(ctx: Ctx, c: ConditionExpression): Cond {
  if (c.conditions !== undefined) {
    const combine = lookup(COMBINE, c.combine as string) ?? "*";
    return [combine, c.conditions.map((child) => encodeCond(ctx, child))];
  }
  const op = lookup(OP_CODES, c.operator as string) ?? (`x:${c.operator}` as const);
  const field = ctx.ref(c.field as string);
  // No value means two elements: [i, op, undefined] would become null in JSON.
  return c.value === undefined ? [field, op] : [field, op, c.value];
}

function encodeFlag(ctx: Ctx, v: boolean | ConditionExpression): Flag {
  if (v === true) {
    return 1;
  }
  if (v === false) {
    return 0;
  }
  return encodeCond(ctx, v);
}

/** A rule's parameters in positional order; missing middle values travel as null. */
function ruleArgs(raw: Loose, params: readonly string[]): unknown[] {
  const a = params.map((p) => (raw[p] === undefined ? null : raw[p]));
  while (a.length > 0 && a[a.length - 1] === null) {
    a.pop();
  }
  return a;
}

/** applyIf, severity and unrecognised keys — present only when the rule has them. */
function ruleMeta(ctx: Ctx, raw: Loose, params: readonly string[]): Partial<FlowRuleObject> {
  const meta: Partial<FlowRuleObject> = {};
  if (raw.applyIf !== undefined) {
    meta.if = encodeCond(ctx, raw.applyIf as ConditionExpression);
  }
  const e = extras(raw, new Set([...RULE_META, ...params])) ?? {};
  if (raw.severity !== undefined) {
    const sv = lookup(SEVERITY, raw.severity as string);
    if (sv === undefined) {
      e.severity = raw.severity;
    } else {
      meta.sv = sv;
    }
  }
  if (!isEmpty(e)) {
    meta.e = e;
  }
  return meta;
}

type FlowRuleObject = Exclude<FlowRule, unknown[]>;

function encodeRule(ctx: Ctx, r: ValidationRule): { rule: FlowRule; message?: string } {
  const raw = r as unknown as Loose;
  const type = raw.type as string;
  const code = lookup(RULE_CODES, type) ?? (`x:${type}` as const);
  const params = lookup(RULE_PARAMS, type) ?? [];
  const a = ruleArgs(raw, params);
  const meta = ruleMeta(ctx, raw, params);
  const message = typeof raw.message === "string" ? raw.message : undefined;
  const rule: FlowRule = isEmpty(meta) ? [code, ...a] : { r: code, a, ...meta };
  return { rule, message };
}

// ── Question parts ──

function encodeLogic(ctx: Ctx, src: Question, fq: FlowQuestion, x: Loose): void {
  if (src.required !== undefined) {
    fq.r = encodeFlag(ctx, src.required);
  }
  if (src.showIf !== undefined) {
    fq.c = encodeCond(ctx, src.showIf);
  }
  if (src.disabled !== undefined) {
    fq.di = encodeFlag(ctx, src.disabled);
  }
  if (src.readonly !== undefined) {
    fq.ro = encodeFlag(ctx, src.readonly);
  }
  if (src.step !== undefined) {
    fq.sp = src.step ? 1 : 0;
  }
  if (src.prefillKey !== undefined) {
    fq.p = src.prefillKey;
  }
  if (src.validateOn !== undefined) {
    const vo = lookup(VALIDATE_ON, src.validateOn);
    if (vo === undefined) {
      x.validateOn = src.validateOn;
    } else {
      fq.vo = vo;
    }
  }
}

function encodeValidation(ctx: Ctx, src: Question, fq: FlowQuestion, qc: QuestionContent): void {
  if (src.validation === undefined) {
    return;
  }
  const messages: Record<number, string> = {};
  fq.v = src.validation.map((r, i) => {
    const { rule, message } = encodeRule(ctx, r);
    if (message !== undefined) {
      messages[i] = message;
    }
    return rule;
  });
  if (!isEmpty(messages)) {
    qc.m = messages;
  }
}

/** Values (and exclusivity) are logic; labels, help and icons are content. */
function encodeOptions(src: Question, fq: FlowQuestion, qc: QuestionContent): void {
  if (src.options === undefined) {
    return;
  }
  const ox: Record<number, 0 | 1> = {};
  fq.o = src.options.map((o) => o.value);
  qc.o = src.options.map((o, j) => {
    if (o.exclusive !== undefined) {
      ox[j] = o.exclusive ? 1 : 0;
    }
    const oc: OptionContent = { l: o.label };
    if (o.helpText !== undefined) {
      oc.h = o.helpText;
    }
    if (o.icon !== undefined) {
      oc.ic = o.icon;
    }
    const unknown = extras(o as unknown as Loose, OPTION_KEYS);
    if (unknown) {
      oc.x = unknown;
    }
    return oc;
  });
  if (!isEmpty(ox)) {
    fq.ox = ox;
  }
}

function encodeText(raw: Loose, qc: QuestionContent, x: Loose): void {
  const target = qc as Loose;
  for (const [key, short] of FORMAT_FIELDS) {
    if (raw[key] === undefined) {
      continue;
    }
    const code = lookup(FORMAT, raw[key] as string);
    if (code === undefined) {
      x[key] = raw[key];
    } else {
      target[short] = code;
    }
  }
  for (const [key, short] of TEXT_FIELDS) {
    if (raw[key] !== undefined) {
      target[short] = raw[key];
    }
  }
}

// ── Config ──

type ConfigKind = "logic" | "runtime" | "count" | "items" | "nested" | "content";

function classifyConfigKey(rules: ConfigRule, key: string, value: unknown): ConfigKind {
  // The discriminator the validator and engine branch on: logic, not text.
  if (key === "type") {
    return "logic";
  }
  if (rules.logic?.includes(key)) {
    return "logic";
  }
  if (rules.runtime?.includes(key)) {
    return "runtime";
  }
  if (!Array.isArray(value)) {
    return "content";
  }
  if (rules.count?.includes(key)) {
    return "count";
  }
  if (rules.items && lookup(rules.items, key)) {
    return "items";
  }
  return rules.nested === key ? "nested" : "content";
}

type ConfigParts = {
  logic: Loose;
  text: Loose;
  secret: Loose;
  nested?: (QuestionRuntime | null)[];
};

function splitConfig(ctx: Ctx, type: string, config: Loose): ConfigParts {
  const rules = lookup(CONFIG_RULES, type) ?? {};
  const parts: ConfigParts = { logic: {}, text: {}, secret: {} };
  for (const [key, value] of Object.entries(config)) {
    if (value === undefined) {
      continue;
    }
    const kind = classifyConfigKey(rules, key, value);
    if (kind === "logic") {
      parts.logic[key] = value;
    } else if (kind === "runtime") {
      parts.secret[key] = value;
    } else if (kind === "content") {
      parts.text[key] = value;
    } else {
      splitConfigArray(ctx, { kind, key, list: value as unknown[], rules }, parts);
    }
  }
  return parts;
}

type ArraySplit = { kind: ConfigKind; key: string; list: unknown[]; rules: ConfigRule };

/** count: length is logic. items: per-item split. nested: question-shaped, recursive. */
function splitConfigArray(ctx: Ctx, job: ArraySplit, parts: ConfigParts): void {
  const { kind, key, list, rules } = job;
  if (kind === "count") {
    parts.logic[key] = list.length;
    parts.text[key] = list;
    return;
  }
  if (kind === "items") {
    const keep = lookup(rules.items ?? {}, key) ?? [];
    parts.logic[key] = list.map((item) => pick(item as Loose, keep, true));
    parts.text[key] = list.map((item) => pick(item as Loose, keep, false));
    return;
  }
  const encoded = list.map((field) => encodeQuestion(ctx, field as Question));
  parts.logic[key] = encoded.map((p) => p.fq);
  parts.text[key] = encoded.map((p) => p.qc);
  if (encoded.some((p) => p.rt)) {
    parts.nested = encoded.map((p) => p.rt ?? null);
  }
}

function encodeConfig(ctx: Ctx, src: Question, fq: FlowQuestion, qc: QuestionContent) {
  if (src.config === undefined) {
    return undefined;
  }
  const parts = splitConfig(ctx, src.type as string, src.config as unknown as Loose);
  if (!isEmpty(parts.logic)) {
    fq.g = parts.logic;
  }
  if (!isEmpty(parts.text)) {
    qc.g = parts.text;
  }
  const rt: QuestionRuntime = {};
  if (!isEmpty(parts.secret)) {
    rt.g = parts.secret;
  }
  if (parts.nested) {
    rt.f = parts.nested;
  }
  return isEmpty(rt) ? undefined : rt;
}

// ── Questions, sections, root ──

function encodeQuestion(ctx: Ctx, src: Question): Encoded {
  const raw = src as unknown as Loose;
  const type = src.type as string;
  const fq: FlowQuestion = {
    i: ctx.ref(src.id),
    t: lookup(TYPE_CODES, type) ?? (`x:${type}` as const),
  };
  const qc: QuestionContent = { l: src.label };
  const x: Loose = {};

  encodeLogic(ctx, src, fq, x);
  encodeValidation(ctx, src, fq, qc);
  encodeOptions(src, fq, qc);
  encodeText(raw, qc, x);
  const rt = encodeConfig(ctx, src, fq, qc);

  for (const key of Object.keys(raw)) {
    const known = QUESTION_LOGIC.has(key) || QUESTION_CONTENT.has(key);
    if (!known && raw[key] !== undefined) {
      x[key] = raw[key];
      ctx.unclassified.push(`questions.${src.id}.${key}`);
    }
  }
  if (!isEmpty(x)) {
    qc.x = x;
  }
  return { fq, qc, rt };
}

function encodeSection(ctx: Ctx, src: Section, questionPositions: number[]) {
  const fs: FlowSection = { i: ctx.ref(src.id), q: questionPositions };
  if (src.showIf !== undefined) {
    fs.c = encodeCond(ctx, src.showIf);
  }
  if (src.onExit !== undefined) {
    fs.x = { r: src.onExit.rules.map((r) => [encodeCond(ctx, r.condition), ctx.ref(r.jumpTo)]) };
    if (src.onExit.default !== undefined) {
      fs.x.d = ctx.ref(src.onExit.default);
    }
  }
  const sc: SectionContent = { t: src.title };
  if (src.description !== undefined) {
    sc.d = src.description;
  }
  if (src.presentation !== undefined) {
    sc.p = src.presentation;
  }
  const unknown = extras(src as unknown as Loose, SECTION_KEYS);
  if (unknown) {
    sc.x = unknown;
    for (const key of Object.keys(unknown)) {
      ctx.unclassified.push(`sections.${src.id}.${key}`);
    }
  }
  return { fs, sc };
}

/** settings and submitAction split three ways; everything else on the root is content. */
function splitRoot(schema: FormEngineSchema) {
  const root: Loose = { ...schema };
  delete root.id;
  delete root.version;
  delete root.sections;
  const runtimeRoot: Loose = {};
  const logic: { st?: Loose; sa?: string } = {};

  for (const [key, spec] of [
    ["settings", SETTINGS_SPLIT],
    ["submitAction", SUBMIT_SPLIT],
  ] as const) {
    const value = schema[key] as Loose | undefined;
    if (value === undefined) {
      continue;
    }
    const part = splitBy(value, spec);
    if (key === "settings") {
      logic.st = part.logic;
    } else {
      logic.sa = part.logic?.type as string | undefined;
    }
    if (part.runtime) {
      runtimeRoot[key] = part.runtime;
    }
    // An object that splits into nothing (e.g. `settings: {}`) stays so it round-trips.
    if (part.content || (!part.logic && !part.runtime)) {
      root[key] = part.content ?? {};
    } else {
      delete root[key];
    }
  }
  return { root, runtimeRoot, ...logic };
}

export type CompileOptions = {
  /**
   * Run the full authoring check first (the one createEngine runs). Default
   * true. Pass false only from a tool that has just validated the schema.
   */
  validate?: boolean;
};

/**
 * Split a schema into its logic (flow map), readable text (content) and host
 * secrets. Pure. Throws FormEngineSchemaError for a schema createEngine would
 * reject, so nothing becomes a flow map without passing today's rules.
 */
export function compile(
  schema: FormEngineSchema,
  options: CompileOptions = {},
): {
  flow: FlowMap;
  content: ContentPack;
  runtime: RuntimePack;
  report: CompileReport;
} {
  if (options.validate !== false) {
    // A check, not a transform: the validator drops unknown keys, and compile
    // must keep them so the round trip stays exact.
    validateSchema(schema);
  }
  const ctx = createContext(schema);
  const q: FlowQuestion[] = [];
  const items: Record<string, QuestionContent> = {};
  const runtimeItems: Record<string, QuestionRuntime> = {};
  const sections: Record<string, SectionContent> = {};

  const s: FlowSection[] = schema.sections.map((section) => {
    const positions = section.questions.map((question) => {
      const { fq, qc, rt } = encodeQuestion(ctx, question);
      items[question.id] = qc;
      if (rt) {
        runtimeItems[question.id] = rt;
      }
      return q.push(fq) - 1;
    });
    const { fs, sc } = encodeSection(ctx, section, positions);
    sections[section.id] = sc;
    return fs;
  });

  const { root, runtimeRoot, st, sa } = splitRoot(schema);
  const displayMode = schema.settings?.displayMode ?? "stepped";
  const flow: FlowMap = {
    f: 1,
    id: schema.id,
    sv: schema.version,
    m: lookup(MODE, displayMode) ?? MODE.stepped,
    k: ctx.k,
    s,
    q,
  };
  if (st) {
    flow.st = st;
  }
  if (sa !== undefined) {
    flow.sa = sa;
  }

  return {
    flow,
    content: { f: 1, id: schema.id, sv: schema.version, root, sections, items },
    runtime: { root: runtimeRoot, items: runtimeItems },
    report: { unclassified: ctx.unclassified },
  };
}
