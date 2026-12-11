import { describe, it, expect } from "vitest";
import { allTemplates } from "@squaredr/fieldcraft-templates";
import { allScenarios } from "@squaredr/fieldcraft-scenarios";
import type { FormEngineSchema } from "../src";
import { compile, expand, validateContent, validateFlow, LIMITS } from "../src/flow";

// A flow map or content pack from the network is untrusted. The validator
// must accept everything compile() produces, reject everything malformed
// with a readable error, and never throw.

type Json = Record<string, unknown>;

const schema = {
  id: "v",
  version: "1.0.0",
  title: "V",
  submitAction: { type: "callback" },
  sections: [
    {
      id: "s1",
      title: "S1",
      questions: [
        { id: "a", type: "number", label: "A", validation: [{ type: "min", value: 1 }] },
        {
          id: "b",
          type: "single_select",
          label: "B",
          showIf: { field: "a", operator: "gt", value: 1 },
          options: [
            { value: "x", label: "X", exclusive: true },
            { value: "y", label: "Y" },
          ],
        },
      ],
      onExit: { rules: [{ condition: { field: "a", operator: "eq", value: 5 }, jumpTo: "s2" }] },
    },
    { id: "s2", title: "S2", questions: [{ id: "c", type: "short_text", label: "C" }] },
  ],
} as unknown as FormEngineSchema;

const good = () => compile(structuredClone(schema));
const flowWith = (mutate: (f: Json) => void) => {
  const flow = JSON.parse(JSON.stringify(good().flow)) as Json;
  mutate(flow);
  return flow;
};
const errorsOf = (flow: unknown) => {
  const result = validateFlow(flow);
  return result.ok ? [] : result.errors;
};

describe("validateFlow accepts what compile produces", () => {
  const all = [...allTemplates.map((t) => t.schema), ...allScenarios.map((s) => s.schema), schema];

  it.each(all.map((s) => [s.id, s] as const))("%s", (_id, s) => {
    const { flow, content } = compile(s);
    const json = JSON.parse(JSON.stringify(flow));

    expect(validateFlow(json)).toEqual({ ok: true, flow: json });
    expect(validateContent(JSON.parse(JSON.stringify(content)), json).ok).toBe(true);
  });
});

describe("validateFlow rejects malformed structure", () => {
  it.each<[string, unknown, RegExp]>([
    ["a non-object", 42, /flow map must be an object/],
    ["null", null, /flow map must be an object/],
    ["an unknown format version", flowWith((f) => (f.f = 2)), /f: unsupported format version/],
    ["a missing id", flowWith((f) => delete f.id), /id: must be a non-empty string/],
    ["a display mode out of range", flowWith((f) => (f.m = 7)), /m: must be 0, 1 or 2/],
    ["a non-string id in k", flowWith((f) => ((f.k as unknown[])[0] = 5)), /k\[0\]/],
    ["duplicate ids in k", flowWith((f) => ((f.k as string[])[1] = "s1")), /k\[1\]: duplicate id/],
  ])("%s", (_label, input, message) => {
    expect(errorsOf(input).join("\n")).toMatch(message);
  });
});

describe("validateFlow rejects references that point nowhere", () => {
  const q = (f: Json) => f.q as Json[];
  const s = (f: Json) => f.s as Json[];

  it.each<[string, (f: Json) => void, RegExp]>([
    ["a section id index", (f) => (s(f)[0].i = 99), /s\[0\]\.i: id index out of range/],
    ["a question id index", (f) => (q(f)[0].i = -1), /q\[0\]\.i: id index out of range/],
    ["a section's question position", (f) => ((s(f)[0].q as number[])[0] = 9), /s\[0\]\.q\[0\]/],
    ["a condition's field", (f) => ((q(f)[1].c as unknown[])[0] = 50), /q\[1\]\.c: id index/],
    ["a jump target", (f) => (((s(f)[0].x as Json).r as unknown[][])[0][1] = 77), /s\[0\]\.x/],
    ["an option index in ox", (f) => (q(f)[1].ox = { 5: 1 }), /q\[1\]\.ox: option 5/],
  ])("%s", (_label, mutate, message) => {
    expect(errorsOf(flowWith(mutate)).join("\n")).toMatch(message);
  });

  it("a question claimed by two sections", () => {
    const flow = flowWith((f) => ((f.s as Json[])[1].q as number[]).push(0));
    expect(errorsOf(flow).join("\n")).toMatch(/question 0 is in more than one section/);
  });

  it("a question in no section", () => {
    const flow = flowWith((f) => ((f.s as Json[])[1].q = []));
    expect(errorsOf(flow).join("\n")).toMatch(/question 2 is in no section/);
  });
});

describe("validateFlow rejects unknown codes", () => {
  const q = (f: Json) => f.q as Json[];

  it.each<[string, (f: Json) => void, RegExp]>([
    ["a type code", (f) => (q(f)[0].t = "zz"), /q\[0\]\.t: unknown type "zz"/],
    ["an empty custom type", (f) => (q(f)[0].t = "x:"), /q\[0\]\.t: unknown type "x:"/],
    ["an operator", (f) => ((q(f)[1].c as unknown[])[1] = "~~"), /unknown operator "~~"/],
    ["a rule code", (f) => (q(f)[0].v = [["zz", 1]]), /q\[0\]\.v\[0\]: unknown rule "zz"/],
    ["a malformed rule object", (f) => (q(f)[0].v = [{ r: "mn" }]), /q\[0\]\.v\[0\]\.a/],
    ["a flag that is not 0, 1 or a condition", (f) => (q(f)[0].r = 2), /q\[0\]\.r/],
    ["an ox value other than 0 or 1", (f) => (q(f)[1].ox = { 0: 5 }), /q\[1\]\.ox/],
    ["a leaf of the wrong length", (f) => (q(f)[1].c = [0]), /q\[1\]\.c: malformed condition/],
    ["a fractional id index", (f) => (q(f)[0].i = 0.5), /q\[0\]\.i/],
  ])("%s", (_label, mutate, message) => {
    expect(errorsOf(flowWith(mutate)).join("\n")).toMatch(message);
  });

  it("accepts a custom type and an x: operator", () => {
    const flow = flowWith((f) => {
      (f.q as Json[])[0].t = "x:my_widget";
      ((f.q as Json[])[1].c as unknown[])[1] = "x:near";
    });
    expect(validateFlow(flow).ok).toBe(true);
  });
});

describe("validateFlow rejects hostile input", () => {
  it.each(["__proto__", "constructor", "prototype"])("a %s key anywhere", (key) => {
    const flow = flowWith(() => undefined);
    const raw = JSON.stringify(flow).replace('"m":', `"g":{"${key}":{"polluted":true}},"m":`);

    expect(errorsOf(JSON.parse(raw)).join("\n")).toMatch(new RegExp(`forbidden key "${key}"`));
  });

  it("conditions nested deeper than the limit, without overflowing the stack", () => {
    let deep: unknown = [0, "=", 1];
    for (let i = 0; i < 10_000; i++) {
      deep = ["&", [deep]];
    }
    const flow = flowWith((f) => ((f.q as Json[])[1].c = deep));

    expect(() => validateFlow(flow)).not.toThrow();
    expect(errorsOf(flow).join("\n")).toMatch(/nested deeper than/);
  });

  it("input larger than the size limit", () => {
    const flow = flowWith((f) => {
      f.k = Array.from({ length: LIMITS.maxNodes + 1 }, (_, i) => `id${i}`);
    });
    expect(errorsOf(flow).join("\n")).toMatch(/larger than/);
  });

  it("never throws on garbage", () => {
    let seed = 7;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const junk = (depth: number): unknown => {
      const r = rand();
      if (depth > 3 || r < 0.3) {
        return [null, 1, -1, 0.5, "x", "", true, "__proto__"][Math.floor(rand() * 8)];
      }
      if (r < 0.6) {
        return Array.from({ length: Math.floor(rand() * 4) }, () => junk(depth + 1));
      }
      const keys = ["f", "id", "sv", "m", "k", "s", "q", "i", "t", "c", "v", "x", "g"];
      return Object.fromEntries(keys.filter(() => rand() < 0.5).map((k) => [k, junk(depth + 1)]));
    };
    for (let i = 0; i < 2_000; i++) {
      const input = junk(0);
      expect(() => validateFlow(input)).not.toThrow();
      expect(() => validateFlow(flowWith((f) => (f.q = [input])))).not.toThrow();
    }
  });

  it("caps the error list so a huge bad input cannot flood the caller", () => {
    const flow = flowWith((f) => {
      f.q = Array.from({ length: 500 }, () => ({ i: -1, t: "zz" }));
    });
    expect(errorsOf(flow).length).toBeLessThanOrEqual(LIMITS.maxErrors);
  });
});

describe("validateContent", () => {
  const { flow, content } = good();
  const contentWith = (mutate: (c: Json) => void) => {
    const copy = JSON.parse(JSON.stringify(content)) as Json;
    mutate(copy);
    return validateContent(copy, flow);
  };
  const errs = (r: ReturnType<typeof validateContent>) => (r.ok ? "" : r.errors.join("\n"));

  it("rejects content for another version of the form", () => {
    expect(errs(contentWith((c) => (c.sv = "9.9.9")))).toMatch(/sv: content is for version/);
  });

  it("rejects content for another form", () => {
    expect(errs(contentWith((c) => (c.id = "other")))).toMatch(/id: content is for form/);
  });

  it("rejects an item the flow map does not know", () => {
    const r = contentWith((c) => ((c.items as Json).ghost = { l: "Ghost" }));
    expect(errs(r)).toMatch(/items\.ghost: not in the flow map/);
  });

  it("rejects a label that is not a string", () => {
    expect(errs(contentWith((c) => (((c.items as Json).a as Json).l = 5)))).toMatch(/items\.a\.l/);
  });

  it("rejects forbidden keys in content", () => {
    const raw = JSON.stringify(content).replace('"l":"A"', '"l":"A","x":{"__proto__":{"p":1}}');
    const r = validateContent(JSON.parse(raw), flow);
    expect(errs(r)).toMatch(/forbidden key "__proto__"/);
  });

  it("accepts partial content, as the lean path loads it step by step", () => {
    const r = contentWith((c) => {
      c.items = { a: (c.items as Json).a };
      c.sections = {};
    });
    expect(r.ok).toBe(true);
  });
});

describe("expand, even without validation", () => {
  it("does not let a __proto__ key in content change any prototype", () => {
    const { flow, content } = good();
    const raw = JSON.stringify(content).replace('"l":"A"', '"l":"A","x":{"__proto__":{"p":1}}');

    const out = expand(flow, JSON.parse(raw)) as unknown as {
      sections: { questions: object[] }[];
    };
    const question = out.sections[0].questions[0];

    expect(Object.getPrototypeOf(question)).toBe(Object.prototype);
    expect((question as Json).p).toBeUndefined();
    expect(({} as Json).p).toBeUndefined();
  });
});
