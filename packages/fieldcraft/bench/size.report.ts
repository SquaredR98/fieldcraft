import { it } from "vitest";
import { allTemplates } from "@squaredr/fieldcraft-templates";
import type { FormEngineSchema } from "../src";
import { compile, type FlowMap } from "../src/flow";
import { makeSyntheticForm } from "./synthetic";
import { measure, sizeOf, type Size } from "./measure";

// pnpm size-report — prints the figures as markdown. Not part of `pnpm test`.

const HEADER = ["Form", "Questions", "Schema", "Flow map", "Content", "First step"];

const kb = (n: number) => (n / 1024).toFixed(1);
const pct = (part: number, whole: number) => `${Math.round((part / whole) * 100)}%`;

function stepped(schema: FormEngineSchema): FormEngineSchema {
  return { ...schema, id: `${schema.id}-stepped`, settings: { displayMode: "stepped" } };
}

function row(schema: FormEngineSchema): string {
  const m = measure(schema);
  const count = schema.sections.reduce((n, s) => n + s.questions.length, 0);
  const cells = [
    schema.id,
    count,
    kb(m.schema.gz),
    `${kb(m.flow.gz)} (${pct(m.flow.gz, m.schema.gz)})`,
    kb(m.content.gz),
    `${kb(m.firstStep.gz)} (${pct(m.firstStep.gz, m.schema.gz)})`,
  ];
  return `| ${cells.join(" | ")} |`;
}

/** Rename every key inside `g` and `st` to a short code, to price key-shortening. */
function withShortKeys(flow: FlowMap): FlowMap {
  const codes = new Map<string, string>();
  const short = (key: string) => {
    if (!codes.has(key)) {
      codes.set(key, codes.size.toString(36));
    }
    return codes.get(key) as string;
  };
  const rename = (obj: Record<string, unknown> | undefined) =>
    obj && Object.fromEntries(Object.entries(obj).map(([k, v]) => [short(k), v]));
  return { ...flow, st: rename(flow.st), q: flow.q.map((q) => ({ ...q, g: rename(q.g) })) };
}

function keyExperiment(schemas: FormEngineSchema[]): string {
  const total = (pick: (f: FlowMap) => unknown): Size =>
    schemas
      .map((s) => sizeOf(pick(compile(s).flow)))
      .reduce((a, b) => ({ raw: a.raw + b.raw, gz: a.gz + b.gz }), { raw: 0, gz: 0 });
  const plain = total((f) => f);
  const shortened = total(withShortKeys);
  const savedGz = pct(plain.gz - shortened.gz, plain.gz);
  return [
    "| | raw | gzipped |",
    "|---|---|---|",
    `| config/settings keys as written | ${kb(plain.raw)} KB | ${kb(plain.gz)} KB |`,
    `| keys shortened | ${kb(shortened.raw)} KB | ${kb(shortened.gz)} KB |`,
    `| saving | ${pct(plain.raw - shortened.raw, plain.raw)} | ${savedGz} |`,
  ].join("\n");
}

it("prints the size report", () => {
  const forms = [
    ...allTemplates.map((t) => t.schema),
    makeSyntheticForm(100),
    makeSyntheticForm(1000),
    stepped(makeSyntheticForm(1000)),
  ];
  const report = [
    `| ${HEADER.join(" | ")} |`,
    "|---|---|---|---|---|---|",
    ...forms.map(row),
    "",
    "Key-shortening experiment (all forms above, flow maps only):",
    "",
    keyExperiment(forms),
  ].join("\n");
  console.log(`\n${report}\n`);
});
