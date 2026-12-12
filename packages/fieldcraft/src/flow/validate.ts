import { OP_NAMES, RULE_NAMES, TYPE_NAMES } from "./codes";
import { FORBIDDEN_KEYS, lookup } from "./encoding";
import { checkConfigValues, checkOptionValues, checkRuleArgs } from "./validate-types";
import type { ContentPack, FlowMap } from "./types";

// A flow map or content pack from the network is untrusted. These checks run
// before the engine touches it, report every problem with a readable path,
// and never throw. Hand-written rather than zod: the engine must stay lean.

export const LIMITS = {
  /** Total values in one input. Far above any real form; stops memory blow-ups. */
  maxNodes: 200_000,
  /** Condition and repeater nesting. Stops stack overflows from hostile input. */
  maxDepth: 32,
  /** Errors reported. A huge bad input cannot flood the caller. */
  maxErrors: 50,
} as const;

export type FlowValidation = { ok: true; flow: FlowMap } | { ok: false; errors: string[] };
export type ContentValidation =
  | { ok: true; content: ContentPack }
  | { ok: false; errors: string[] };

type Rec = Record<string, unknown>;
type Report = { errors: string[]; add: (path: string, message: string) => void };
/** `questions` / `sections`: which id indices are which, so a reference can be checked by kind. */
type Ctx = { ids: number; report: Report; questions: Set<number>; sections: Set<number> };

const isObj = (v: unknown): v is Rec => typeof v === "object" && v !== null && !Array.isArray(v);
const isIndex = (n: unknown, length: number): boolean =>
  Number.isInteger(n) && (n as number) >= 0 && (n as number) < length;
const isCustom = (code: unknown): boolean => typeof code === "string" && /^x:.+/.test(code);
const knownCode = (code: unknown, names: Record<string, string>): boolean =>
  typeof code === "string" && (lookup(names, code) !== undefined || isCustom(code));

function createReport(): Report {
  const errors: string[] = [];
  const add = (path: string, message: string) => {
    if (errors.length < LIMITS.maxErrors) {
      errors.push(path ? `${path}: ${message}` : message);
    }
  };
  return { errors, add };
}

type Frame = [node: unknown, path: string, depth: number];

function keyPath(path: string, key: string, depth: number): string {
  if (depth >= 8) {
    return path;
  }
  return path ? `${path}.${key}` : key;
}

/** Queue an object's children, reporting any forbidden key instead. */
function pushKeys(frame: Frame, stack: Frame[], report: Report): void {
  const [node, path, depth] = frame as [Rec, string, number];
  for (const key of Object.keys(node)) {
    if (FORBIDDEN_KEYS.has(key)) {
      report.add(path || "(root)", `forbidden key "${key}"`);
      continue;
    }
    // Paths only for the first few levels: a deep input must not cost O(n²).
    stack.push([node[key], keyPath(path, key, depth), depth + 1]);
  }
}

/**
 * Walks everything once, iteratively (a recursive walk would overflow on
 * deeply nested input): rejects forbidden keys and oversized input.
 */
function scan(input: unknown, report: Report): boolean {
  const stack: Frame[] = [[input, "", 0]];
  let nodes = 0;
  while (stack.length > 0) {
    const frame = stack.pop() as Frame;
    nodes++;
    if (nodes > LIMITS.maxNodes) {
      report.add("", `input is larger than ${LIMITS.maxNodes} nodes`);
      return false;
    }
    const [node, path, depth] = frame;
    if (Array.isArray(node)) {
      const at = (i: number) => (depth < 8 ? `${path}[${i}]` : path);
      node.forEach((value, i) => stack.push([value, at(i), depth + 1]));
    } else if (isObj(node)) {
      pushKeys(frame, stack, report);
    }
  }
  return true;
}

// ── Conditions, flags, rules ──

function checkIndex(n: unknown, path: string, ctx: Ctx): void {
  if (!isIndex(n, ctx.ids)) {
    ctx.report.add(path, "id index out of range");
  }
}

function checkCond(c: unknown, path: string, ctx: Ctx, depth = 0): void {
  if (depth > LIMITS.maxDepth) {
    ctx.report.add(path, `conditions nested deeper than ${LIMITS.maxDepth}`);
    return;
  }
  if (!Array.isArray(c)) {
    ctx.report.add(path, "malformed condition");
    return;
  }
  if (typeof c[0] === "string") {
    const isGroup = c.length === 2 && ["&", "|", "*"].includes(c[0]) && Array.isArray(c[1]);
    if (!isGroup) {
      ctx.report.add(path, "malformed condition group");
      return;
    }
    (c[1] as unknown[]).forEach((child) => checkCond(child, path, ctx, depth + 1));
    return;
  }
  checkLeaf(c, path, ctx);
}

/** [field, operator] or [field, operator, value]. */
function checkLeaf(c: unknown[], path: string, ctx: Ctx): void {
  if (c.length !== 2 && c.length !== 3) {
    ctx.report.add(path, "malformed condition");
    return;
  }
  checkIndex(c[0], path, ctx);
  // In range is not enough: the id table also holds section ids.
  if (isIndex(c[0], ctx.ids) && !ctx.questions.has(c[0] as number)) {
    ctx.report.add(path, "condition references unknown field");
  }
  if (!knownCode(c[1], OP_NAMES)) {
    ctx.report.add(path, `unknown operator ${JSON.stringify(c[1])}`);
  }
}

function checkFlag(v: unknown, path: string, ctx: Ctx): void {
  if (v === 0 || v === 1) {
    return;
  }
  if (Array.isArray(v)) {
    checkCond(v, path, ctx);
    return;
  }
  ctx.report.add(path, "must be 0, 1 or a condition");
}

function checkRule(rule: unknown, path: string, ctx: Ctx): void {
  if (Array.isArray(rule)) {
    if (!knownCode(rule[0], RULE_NAMES)) {
      ctx.report.add(path, `unknown rule ${JSON.stringify(rule[0])}`);
    }
    checkRuleArgs(rule[0], rule.slice(1), path, ctx.report);
    return;
  }
  if (!isObj(rule)) {
    ctx.report.add(path, "malformed rule");
    return;
  }
  if (!knownCode(rule.r, RULE_NAMES)) {
    ctx.report.add(path, `unknown rule ${JSON.stringify(rule.r)}`);
  }
  if (Array.isArray(rule.a)) {
    checkRuleArgs(rule.r, rule.a, path, ctx.report);
  } else {
    ctx.report.add(`${path}.a`, "must be an array");
  }
  if (rule.if !== undefined) {
    checkCond(rule.if, `${path}.if`, ctx);
  }
  if (rule.sv !== undefined && ![0, 1, 2].includes(rule.sv as number)) {
    ctx.report.add(`${path}.sv`, "must be 0, 1 or 2");
  }
  if (rule.e !== undefined && !isObj(rule.e)) {
    ctx.report.add(`${path}.e`, "must be an object");
  }
}

// ── Questions ──

function checkOptions(q: Rec, path: string, ctx: Ctx): void {
  if (Array.isArray(q.o)) {
    checkOptionValues(q.o, `${path}.o`, ctx.report);
  } else if (q.o !== undefined) {
    ctx.report.add(`${path}.o`, "must be an array");
  }
  if (q.ox === undefined) {
    return;
  }
  if (!isObj(q.ox)) {
    ctx.report.add(`${path}.ox`, "must be an object");
    return;
  }
  const count = Array.isArray(q.o) ? q.o.length : 0;
  for (const [key, value] of Object.entries(q.ox)) {
    if (!isIndex(Number(key), count)) {
      ctx.report.add(`${path}.ox`, `option ${key} is out of range`);
    } else if (value !== 0 && value !== 1) {
      ctx.report.add(`${path}.ox`, `option ${key} must map to 0 or 1`);
    }
  }
}

function checkQuestionDetail(q: Rec, path: string, ctx: Ctx, depth: number): void {
  if (q.v !== undefined) {
    if (Array.isArray(q.v)) {
      q.v.forEach((rule, i) => checkRule(rule, `${path}.v[${i}]`, ctx));
    } else {
      ctx.report.add(`${path}.v`, "must be an array");
    }
  }
  if (q.vo !== undefined && ![0, 1, 2].includes(q.vo as number)) {
    ctx.report.add(`${path}.vo`, "must be 0, 1 or 2");
  }
  if (q.p !== undefined && typeof q.p !== "string") {
    ctx.report.add(`${path}.p`, "must be a string");
  }
  checkOptions(q, path, ctx);
  checkConfig(q, path, ctx, depth);
}

/** The logic half of config: value types, and a repeater's nested questions. */
function checkConfig(q: Rec, path: string, ctx: Ctx, depth: number): void {
  if (q.g === undefined) {
    return;
  }
  if (!isObj(q.g)) {
    ctx.report.add(`${path}.g`, "must be an object");
    return;
  }
  if (typeof q.t === "string") {
    checkConfigValues(q.t, q.g, `${path}.g`, ctx.report);
  }
  if (q.t === "rp" && Array.isArray(q.g.fields)) {
    q.g.fields.forEach((field, j) =>
      checkQuestion(field, `${path}.g.fields[${j}]`, ctx, depth + 1),
    );
  }
}

function checkQuestion(q: unknown, path: string, ctx: Ctx, depth = 0): void {
  if (depth > LIMITS.maxDepth) {
    ctx.report.add(path, `repeaters nested deeper than ${LIMITS.maxDepth}`);
    return;
  }
  if (!isObj(q)) {
    ctx.report.add(path, "must be an object");
    return;
  }
  checkIndex(q.i, `${path}.i`, ctx);
  if (!knownCode(q.t, TYPE_NAMES)) {
    ctx.report.add(`${path}.t`, `unknown type ${JSON.stringify(q.t)}`);
  }
  for (const key of ["r", "di", "ro"]) {
    if (q[key] !== undefined) {
      checkFlag(q[key], `${path}.${key}`, ctx);
    }
  }
  if (q.c !== undefined) {
    checkCond(q.c, `${path}.c`, ctx);
  }
  checkQuestionDetail(q, path, ctx, depth);
}

// ── Sections and the root ──

function checkExit(x: unknown, path: string, ctx: Ctx): void {
  if (!isObj(x) || !Array.isArray(x.r)) {
    ctx.report.add(path, "must be { r: [condition, target][] }");
    return;
  }
  x.r.forEach((entry, j) => {
    if (!Array.isArray(entry) || entry.length !== 2) {
      ctx.report.add(`${path}.r[${j}]`, "must be [condition, target]");
      return;
    }
    checkCond(entry[0], `${path}.r[${j}]`, ctx);
    checkTarget(entry[1], `${path}.r[${j}]`, ctx);
  });
  if (x.d !== undefined) {
    checkTarget(x.d, `${path}.d`, ctx);
  }
}

/** A jump must land on a section, not on a question that shares the id table. */
function checkTarget(target: unknown, path: string, ctx: Ctx): void {
  checkIndex(target, path, ctx);
  if (isIndex(target, ctx.ids) && !ctx.sections.has(target as number)) {
    ctx.report.add(path, "jump target is not a section");
  }
}

function checkSection(section: unknown, path: string, ctx: Ctx, owners: number[]): void {
  if (!isObj(section)) {
    ctx.report.add(path, "must be an object");
    return;
  }
  checkIndex(section.i, `${path}.i`, ctx);
  if (Array.isArray(section.q)) {
    section.q.forEach((pos, j) => {
      if (isIndex(pos, owners.length)) {
        owners[pos as number]++;
      } else {
        ctx.report.add(`${path}.q[${j}]`, "question position out of range");
      }
    });
  } else {
    ctx.report.add(`${path}.q`, "must be an array");
  }
  if (section.c !== undefined) {
    checkCond(section.c, `${path}.c`, ctx);
  }
  if (section.x !== undefined) {
    checkExit(section.x, `${path}.x`, ctx);
  }
}

/** Every question must belong to exactly one section. */
function checkSections(sections: unknown, questionCount: number, ctx: Ctx): void {
  if (!Array.isArray(sections)) {
    ctx.report.add("s", "must be an array");
    return;
  }
  const owners: number[] = new Array(questionCount).fill(0);
  sections.forEach((section, i) => checkSection(section, `s[${i}]`, ctx, owners));
  owners.forEach((count, j) => {
    if (count > 1) {
      ctx.report.add("s", `question ${j} is in more than one section`);
    } else if (count === 0) {
      ctx.report.add("s", `question ${j} is in no section`);
    }
  });
}

function sectionIds(sections: unknown): Set<number> {
  const out = new Set<number>();
  if (Array.isArray(sections)) {
    for (const s of sections) {
      if (isObj(s) && Number.isInteger(s.i)) {
        out.add(s.i as number);
      }
    }
  }
  return out;
}

/** Question ids, including fields nested in repeaters (depth-limited, like everything else). */
function questionIds(questions: unknown, out = new Set<number>(), depth = 0): Set<number> {
  if (!Array.isArray(questions) || depth > LIMITS.maxDepth) {
    return out;
  }
  for (const q of questions) {
    if (!isObj(q)) {
      continue;
    }
    if (Number.isInteger(q.i)) {
      out.add(q.i as number);
    }
    if (q.t === "rp" && isObj(q.g)) {
      questionIds(q.g.fields, out, depth + 1);
    }
  }
  return out;
}

/** Returns the id count, or 0 when `k` itself is unusable. */
function checkIds(k: unknown, report: Report): number {
  if (!Array.isArray(k)) {
    report.add("k", "must be an array");
    return 0;
  }
  const seen = new Set<string>();
  k.forEach((id, i) => {
    if (typeof id !== "string" || id === "") {
      report.add(`k[${i}]`, "must be a non-empty string");
    } else if (seen.has(id)) {
      report.add(`k[${i}]`, "duplicate id");
    } else {
      seen.add(id);
    }
  });
  return k.length;
}

function checkHeader(f: Rec, report: Report): void {
  if (f.f !== 1) {
    report.add("f", "unsupported format version");
  }
  for (const key of ["id", "sv"]) {
    if (typeof f[key] !== "string" || f[key] === "") {
      report.add(key, "must be a non-empty string");
    }
  }
  if (f.m !== 0 && f.m !== 1 && f.m !== 2) {
    report.add("m", "must be 0, 1 or 2");
  }
  if (f.st !== undefined && !isObj(f.st)) {
    report.add("st", "must be an object");
  }
  if (f.sa !== undefined && typeof f.sa !== "string") {
    report.add("sa", "must be a string");
  }
}

/** Check an untrusted flow map. Never throws. */
export function validateFlow(input: unknown): FlowValidation {
  const report = createReport();
  if (!isObj(input)) {
    return { ok: false, errors: ["flow map must be an object"] };
  }
  if (!scan(input, report)) {
    return { ok: false, errors: report.errors };
  }
  checkHeader(input, report);
  const ctx: Ctx = {
    ids: checkIds(input.k, report),
    report,
    questions: questionIds(input.q),
    sections: sectionIds(input.s),
  };
  if (Array.isArray(input.q)) {
    input.q.forEach((q, i) => checkQuestion(q, `q[${i}]`, ctx));
  } else {
    report.add("q", "must be an array");
  }
  checkSections(input.s, Array.isArray(input.q) ? input.q.length : 0, ctx);
  return report.errors.length > 0
    ? { ok: false, errors: report.errors }
    : { ok: true, flow: input as FlowMap };
}

// ── Content ──

type EntrySpec = { name: "sections" | "items"; text: "t" | "l"; label: string };

function checkEntries(map: unknown, spec: EntrySpec, known: Set<string>, report: Report): void {
  if (map === undefined) {
    return;
  }
  if (!isObj(map)) {
    report.add(spec.name, "must be an object");
    return;
  }
  for (const [id, entry] of Object.entries(map)) {
    const path = `${spec.name}.${id}`;
    if (!known.has(id)) {
      report.add(path, "not in the flow map");
    } else if (!isObj(entry)) {
      report.add(path, "must be an object");
    } else if (typeof entry[spec.text] !== "string") {
      report.add(`${path}.${spec.text}`, `${spec.label} must be a string`);
    }
  }
}

const PRESENTATIONS = new Set(["full", "compact", "hidden"]);

/** A section's `p`, if present, is one of the known presentations. */
function checkPresentation(sections: unknown, report: Report): void {
  if (!isObj(sections)) {
    return;
  }
  for (const [id, entry] of Object.entries(sections)) {
    if (isObj(entry) && entry.p !== undefined && !PRESENTATIONS.has(entry.p as string)) {
      report.add(`sections.${id}.p`, "must be full, compact or hidden");
    }
  }
}

/** Check an untrusted content pack (whole or partial) against its flow map. Never throws. */
export function validateContent(input: unknown, flow: FlowMap): ContentValidation {
  const report = createReport();
  if (!isObj(input)) {
    return { ok: false, errors: ["content must be an object"] };
  }
  if (!scan(input, report)) {
    return { ok: false, errors: report.errors };
  }
  if (input.f !== 1) {
    report.add("f", "unsupported format version");
  }
  if (input.id !== flow.id) {
    report.add("id", `content is for form ${JSON.stringify(input.id)}, flow map is "${flow.id}"`);
  }
  if (input.sv !== flow.sv) {
    report.add("sv", `content is for version ${String(input.sv)}, flow map is ${flow.sv}`);
  }
  if (input.root !== undefined && !isObj(input.root)) {
    report.add("root", "must be an object");
  }
  const known = new Set(flow.k);
  checkEntries(input.sections, { name: "sections", text: "t", label: "title" }, known, report);
  checkPresentation(input.sections, report);
  checkEntries(input.items, { name: "items", text: "l", label: "label" }, known, report);
  return report.errors.length > 0
    ? { ok: false, errors: report.errors }
    : { ok: true, content: input as unknown as ContentPack };
}
