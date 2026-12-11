import { describe, it, expect } from "vitest";
import { allTemplates } from "@squaredr/fieldcraft-templates";
import type { FormEngineSchema } from "../src";
import { compile, expand, validateFlow } from "../src/flow";
import { makeSyntheticForm } from "../bench/synthetic";
import { measure } from "../bench/measure";
import { firstStepContent } from "../src/flow";

// Structural size claims that must always hold. The actual figures live in
// the size report (pnpm size-report) and are published only from there.

const big = makeSyntheticForm(1000);
const questionsOf = (s: FormEngineSchema) => s.sections.flatMap((x) => x.questions);

describe("synthetic form", () => {
  it("is deterministic: the same seed gives byte-identical output", () => {
    expect(JSON.stringify(makeSyntheticForm(200, 7))).toBe(
      JSON.stringify(makeSyntheticForm(200, 7)),
    );
  });

  it("has the requested number of questions, all with unique ids", () => {
    const ids = questionsOf(big).map((q) => q.id);
    expect(ids).toHaveLength(1000);
    expect(new Set(ids).size).toBe(1000);
  });

  it("compiles, validates and round-trips exactly", () => {
    const { flow, content, runtime } = compile(big);
    expect(validateFlow(JSON.parse(JSON.stringify(flow))).ok).toBe(true);
    expect(expand(flow, content, runtime)).toEqual(big);
  });

  it("puts none of its question text in the flow map", () => {
    expect(JSON.stringify(compile(big).flow)).not.toMatch(/Question \d|Help:|Part \d/);
  });
});

describe("size claims", () => {
  const forms = [...allTemplates.map((t) => t.schema), big];

  it.each(forms.map((f) => [f.id, f] as const))(
    "%s: flow map smaller than the schema",
    (_id, f) => {
      const m = measure(f);
      expect(m.flow.raw).toBeLessThan(m.schema.raw);
      expect(m.flow.gz).toBeLessThan(m.schema.gz);
    },
  );

  it("the lean first step costs less than the whole schema on a long form", () => {
    const m = measure(big);
    expect(m.firstStep.gz).toBeLessThan(m.schema.gz);
  });

  it("the conversational first step carries exactly one question's content", () => {
    const { flow, content } = compile(big);
    const first = firstStepContent(flow, content);
    expect(Object.keys(first.items)).toEqual(["q1"]);
    expect(Object.keys(first.sections)).toEqual(["s1"]);
  });
});
