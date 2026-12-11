import type { FormEngineSchema, Question, Section } from "../src";

// A deterministic large form for size measurements: the same seed always
// yields byte-identical output. Shaped like a real long intake form — mixed
// types, option lists, help text, conditions, validation messages, jumps.

const WORDS = [
  "your",
  "current",
  "primary",
  "household",
  "annual",
  "recent",
  "preferred",
  "contact",
  "medical",
  "employment",
  "address",
  "history",
  "income",
  "details",
  "coverage",
  "provider",
  "please",
  "describe",
  "select",
  "indicate",
  "how",
  "often",
  "many",
  "which",
  "when",
  "did",
];

const TYPES = [
  "short_text",
  "single_select",
  "number",
  "long_text",
  "multi_select",
  "date",
  "email",
  "rating",
] as const;

const PER_SECTION = 20;

/** Park–Miller LCG: tiny, deterministic, good enough for shaping test data. */
function createRandom(seed: number) {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}

function sentence(rand: () => number, words: number): string {
  return Array.from({ length: words }, () => WORDS[Math.floor(rand() * WORDS.length)]).join(" ");
}

function options(rand: () => number, count: number) {
  return Array.from({ length: count }, (_, i) => ({
    value: `opt_${i + 1}`,
    label: `${sentence(rand, 3)} (${i + 1})`,
  }));
}

function config(type: (typeof TYPES)[number]): Question["config"] {
  if (type === "number") {
    return { type: "number", min: 0, max: 1000, step: 1, prefix: "$" } as Question["config"];
  }
  if (type === "rating") {
    return { type: "rating", max: 5 } as Question["config"];
  }
  return undefined;
}

function question(rand: () => number, n: number): Question {
  const type = TYPES[n % TYPES.length];
  const q: Record<string, unknown> = {
    id: `q${n}`,
    type,
    label: `Question ${n}: ${sentence(rand, 8)}?`,
  };
  if (n % 3 === 0) {
    q.helpText = `Help: ${sentence(rand, 14)}.`;
  }
  if (n % 2 === 0) {
    q.required = true;
  }
  if (type === "single_select" || type === "multi_select") {
    q.options = options(rand, type === "single_select" ? 5 : 4);
  }
  if (type === "email") {
    q.validation = [{ type: "email", message: `Enter a valid email for ${sentence(rand, 3)}.` }];
  }
  if (type === "number") {
    q.validation = [{ type: "min", value: 1, message: `Must be at least 1 ${sentence(rand, 2)}.` }];
  }
  const cfg = config(type);
  if (cfg) {
    q.config = cfg;
  }
  // Every fourth question depends on the select just before it.
  if (n % 4 === 2 && n > 1) {
    q.showIf = { field: `q${n - 1}`, operator: "eq", value: "opt_1" };
  }
  return q as unknown as Question;
}

function section(rand: () => number, index: number, questions: Question[]): Section {
  const s: Record<string, unknown> = {
    id: `s${index}`,
    title: `Part ${index}: ${sentence(rand, 4)}`,
    description: sentence(rand, 12),
    questions,
  };
  const first = questions.find((q) => q.type === "single_select");
  if (index % 5 === 0 && first) {
    s.onExit = {
      rules: [
        { condition: { field: first.id, operator: "eq", value: "opt_2" }, jumpTo: `s${index + 2}` },
      ],
    };
  }
  return s as unknown as Section;
}

/** A conversational form with `count` questions in sections of 20. */
export function makeSyntheticForm(count: number, seed = 1): FormEngineSchema {
  const rand = createRandom(seed);
  const all = Array.from({ length: count }, (_, i) => question(rand, i + 1));
  const sectionCount = Math.ceil(count / PER_SECTION);
  const sections = Array.from({ length: sectionCount }, (_, i) =>
    section(rand, i + 1, all.slice(i * PER_SECTION, (i + 1) * PER_SECTION)),
  );
  // A jump target past the last section would not resolve; drop those rules.
  for (const s of sections) {
    const target = s.onExit?.rules[0]?.jumpTo;
    if (target && !sections.some((x) => x.id === target)) {
      delete s.onExit;
    }
  }
  return {
    id: `synthetic-${count}`,
    version: "1.0.0",
    title: `Synthetic ${count}-question form`,
    submitAction: { type: "callback" },
    settings: { displayMode: "conversational", allowDraftSave: true },
    sections,
  } as FormEngineSchema;
}
