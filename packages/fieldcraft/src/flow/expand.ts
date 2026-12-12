import type { FormEngineSchema, Question, Section } from "../types/schema";
import type { ConditionExpression } from "../types/conditions";
import type { ValidationRule } from "../types/validation";
import { OP_NAMES, RULE_NAMES, TYPE_NAMES } from "./codes";
import {
  COMBINE_NAME,
  CONFIG_RULES,
  FORMAT,
  FORMAT_FIELDS,
  RULE_PARAMS,
  SEVERITY,
  TEXT_FIELDS,
  VALIDATE_ON,
  lookup,
  mergeParts,
  reverse,
  safeAssign,
  type ConfigRule,
} from "./encoding";
import type {
  Cond,
  ContentPack,
  Flag,
  FlowMap,
  FlowQuestion,
  FlowRule,
  FlowSection,
  QuestionContent,
  QuestionRuntime,
  RuntimePack,
} from "./types";

type Loose = Record<string, unknown>;
type Parts = { fq: FlowQuestion; qc?: QuestionContent; rt?: QuestionRuntime };

/** What a step looks like before its content has loaded: logic, and no text. */
const NO_TEXT: QuestionContent = { l: "" };

const SEVERITY_NAME = reverse(SEVERITY);
const VALIDATE_ON_NAME = reverse(VALIDATE_ON);
const FORMAT_NAME = reverse(FORMAT);

const name = (code: string, table: Record<string, string>): string =>
  code.startsWith("x:") ? code.slice(2) : (lookup(table, code) ?? code);

function without(obj: Loose | undefined, keys: string[]): Loose | undefined {
  if (!obj) {
    return undefined;
  }
  const out = { ...obj };
  for (const key of keys) {
    delete out[key];
  }
  return out;
}

// ── Conditions, flags and rules ──

function decodeCond(k: string[], c: Cond): ConditionExpression {
  if (typeof c[0] === "string") {
    const [combine, conditions] = c as ["&" | "|" | "*", Cond[]];
    const group: ConditionExpression = { conditions: conditions.map((x) => decodeCond(k, x)) };
    if (combine !== "*") {
      group.combine = COMBINE_NAME[combine];
    }
    return group;
  }
  const leaf = { field: k[c[0]], operator: name(c[1] as string, OP_NAMES) } as ConditionExpression;
  if (c.length > 2) {
    leaf.value = c[2];
  }
  return leaf;
}

function decodeFlag(k: string[], f: Flag): boolean | ConditionExpression {
  if (f === 1) {
    return true;
  }
  if (f === 0) {
    return false;
  }
  return decodeCond(k, f);
}

function decodeRule(k: string[], fr: FlowRule, message: string | undefined): ValidationRule {
  const code = Array.isArray(fr) ? fr[0] : fr.r;
  const a = Array.isArray(fr) ? fr.slice(1) : fr.a;
  const type = name(code, RULE_NAMES);
  const out: Loose = { type };
  (lookup(RULE_PARAMS, type) ?? []).forEach((p, j) => {
    if (a[j] !== undefined && a[j] !== null) {
      out[p] = a[j];
    }
  });
  if (message !== undefined) {
    out.message = message;
  }
  if (!Array.isArray(fr)) {
    if (fr.if !== undefined) {
      out.applyIf = decodeCond(k, fr.if);
    }
    if (fr.sv !== undefined) {
      out.severity = SEVERITY_NAME[fr.sv];
    }
    safeAssign(out, fr.e);
  }
  return out as unknown as ValidationRule;
}

// ── Question parts ──

function decodeLogic(k: string[], fq: FlowQuestion, qc: QuestionContent, out: Loose): void {
  if (fq.r !== undefined) {
    out.required = decodeFlag(k, fq.r);
  }
  if (fq.c !== undefined) {
    out.showIf = decodeCond(k, fq.c);
  }
  if (fq.di !== undefined) {
    out.disabled = decodeFlag(k, fq.di);
  }
  if (fq.ro !== undefined) {
    out.readonly = decodeFlag(k, fq.ro);
  }
  if (fq.sp !== undefined) {
    out.step = fq.sp === 1;
  }
  if (fq.v !== undefined) {
    out.validation = fq.v.map((r, i) => decodeRule(k, r, qc.m?.[i]));
  }
  if (fq.vo !== undefined) {
    out.validateOn = VALIDATE_ON_NAME[fq.vo];
  }
  if (fq.p !== undefined) {
    out.prefillKey = fq.p;
  }
}

function decodeOptions(fq: FlowQuestion, qc: QuestionContent): Loose[] | undefined {
  return fq.o?.map((value, j) => {
    const oc = qc.o?.[j];
    const option: Loose = { value, label: oc?.l ?? "" };
    if (oc?.h !== undefined) {
      option.helpText = oc.h;
    }
    if (oc?.ic !== undefined) {
      option.icon = oc.ic;
    }
    if (fq.ox?.[j] !== undefined) {
      option.exclusive = fq.ox[j] === 1;
    }
    return safeAssign(option, oc?.x);
  });
}

function decodeText(qc: QuestionContent, out: Loose): void {
  const source = qc as Loose;
  for (const [key, short] of FORMAT_FIELDS) {
    if (source[short] !== undefined) {
      out[key] = FORMAT_NAME[source[short] as number];
    }
  }
  for (const [key, short] of TEXT_FIELDS) {
    if (source[short] !== undefined) {
      out[key] = source[short];
    }
  }
}

// ── Config ──

/** Rejoin item arrays split per item: each element is its content half plus its logic half. */
function joinItems(logic: Loose[] | undefined, text: Loose[] | undefined): Loose[] {
  return (logic ?? text ?? []).map((_, j) => ({ ...text?.[j], ...logic?.[j] }));
}

/** Item arrays rejoin per item; count arrays come back from content (the text). */
function decodeArrays(rules: ConfigRule, logic: Loose, text: Loose, out: Loose): void {
  for (const key of Object.keys(rules.items ?? {})) {
    if (logic[key] || text[key]) {
      out[key] = joinItems(logic[key] as Loose[], text[key] as Loose[]);
    }
  }
  for (const key of rules.count ?? []) {
    if (text[key] !== undefined) {
      out[key] = text[key];
    }
  }
}

/** Repeater fields: nested questions, decoded recursively with their own parts. */
function decodeNested(k: string[], key: string, parts: Parts): Question[] | undefined {
  const fields = parts.fq.g?.[key] as FlowQuestion[] | undefined;
  if (!fields) {
    return undefined;
  }
  const texts = (parts.qc?.g?.[key] ?? []) as QuestionContent[];
  const runtimes = parts.rt?.f ?? [];
  return fields.map((fq, j) =>
    decodeQuestion(k, { fq, qc: texts[j], rt: runtimes[j] ?? undefined }),
  );
}

/** Config keys that are not plain merges: item arrays, count arrays, nested fields. */
function specialKeys(rules: ConfigRule): string[] {
  const nested = rules.nested ? [rules.nested] : [];
  return [...Object.keys(rules.items ?? {}), ...(rules.count ?? []), ...nested];
}

function decodeConfig(k: string[], type: string, parts: Parts): Loose | undefined {
  const logic = parts.fq.g;
  const text = parts.qc?.g;
  const secret = parts.rt?.g;
  if (!logic && !text && !secret) {
    return undefined;
  }
  const rules = lookup(CONFIG_RULES, type) ?? {};
  const special = specialKeys(rules);
  const out = mergeParts(without(text, special), without(logic, special), secret);
  decodeArrays(rules, logic ?? {}, text ?? {}, out);
  if (rules.nested) {
    const nested = decodeNested(k, rules.nested, parts);
    if (nested) {
      out[rules.nested] = nested;
    }
  }
  return out;
}

// ── Questions, sections, root ──

function decodeQuestion(k: string[], given: Parts): Question {
  const qc = given.qc ?? NO_TEXT;
  const parts = { ...given, qc };
  const { fq } = parts;
  const type = name(fq.t, TYPE_NAMES);
  const out: Loose = { id: k[fq.i], type, label: qc.l };

  decodeLogic(k, fq, qc, out);
  const options = decodeOptions(fq, qc);
  if (options !== undefined) {
    out.options = options;
  }
  decodeText(qc, out);
  const config = decodeConfig(k, type, parts);
  if (config !== undefined) {
    out.config = config;
  }
  return safeAssign(out, qc.x) as unknown as Question;
}

function decodeSection(flow: FlowMap, fs: FlowSection, packs: Packs): Section {
  const { content, runtime } = packs;
  const k = flow.k;
  const sc = content.sections?.[k[fs.i]] ?? { t: "" };
  const questions = fs.q.map((pos) => {
    const fq = flow.q[pos];
    const qid = k[fq.i];
    return decodeQuestion(k, { fq, qc: content.items?.[qid], rt: runtime?.items[qid] });
  });
  const out: Loose = { id: k[fs.i], title: sc.t, questions };
  if (sc.d !== undefined) {
    out.description = sc.d;
  }
  if (sc.p !== undefined) {
    out.presentation = sc.p;
  }
  if (fs.c !== undefined) {
    out.showIf = decodeCond(k, fs.c);
  }
  if (fs.x !== undefined) {
    const rules = fs.x.r.map(([c, target]) => ({ condition: decodeCond(k, c), jumpTo: k[target] }));
    out.onExit = fs.x.d === undefined ? { rules } : { rules, default: k[fs.x.d] };
  }
  return safeAssign(out, sc.x) as unknown as Section;
}

/** Content may be partial (the lean path loads it per step) or absent (decode). */
type ContentInput = Partial<Pick<ContentPack, "root" | "sections" | "items">>;
type Packs = { content: ContentInput; runtime?: RuntimePack };

/** settings and submitAction come back from their three parts. */
function decodeRoot(flow: FlowMap, packs: Packs): Loose {
  const { content, runtime } = packs;
  const contentRoot = content.root ?? {};
  const root: Loose = { ...contentRoot };
  const settings = [
    contentRoot.settings as Loose | undefined,
    flow.st,
    runtime?.root.settings as Loose | undefined,
  ];
  if (settings.some(Boolean)) {
    root.settings = mergeParts(...settings);
  }
  const submit = [
    contentRoot.submitAction as Loose | undefined,
    flow.sa === undefined ? undefined : { type: flow.sa },
    runtime?.root.submitAction as Loose | undefined,
  ];
  if (submit.some(Boolean)) {
    root.submitAction = mergeParts(...submit);
  }
  return root;
}

/**
 * Rebuild the authoring schema. Inverse of compile(). Without `runtime`, the
 * host-supplied fields (secrets, endpoints, functions) are simply absent.
 */
export function expand(
  flow: FlowMap,
  content: ContentInput = {},
  runtime?: RuntimePack,
): FormEngineSchema {
  const packs: Packs = { content, runtime };
  const sections = flow.s.map((fs) => decodeSection(flow, fs, packs));
  const root = decodeRoot(flow, packs);
  return { ...root, id: flow.id, version: flow.sv, sections } as FormEngineSchema;
}

/**
 * The engine's view of a form: everything that decides behaviour, and no text.
 * Same shape as the authoring schema, so the engine's proven modules run on it
 * unchanged.
 */
export function decode(flow: FlowMap): FormEngineSchema {
  return expand(flow);
}
