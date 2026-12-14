import type { OpCode, RuleCode, TypeCode } from "./codes";

/** Leaf: [field k-index, operator] or [field, operator, value]. Group: [combine, conditions]. */
export type Cond =
  | [number, OpCode | `x:${string}`]
  | [number, OpCode | `x:${string}`, unknown]
  | ["&" | "|" | "*", Cond[]];

/** Positional form, or the object form when applyIf / severity / extra keys are present. */
export type FlowRule =
  | [RuleCode | `x:${string}`, ...unknown[]]
  | {
      r: RuleCode | `x:${string}`;
      a: unknown[];
      if?: Cond;
      sv?: 0 | 1 | 2;
      e?: Record<string, unknown>;
    };

export type Flag = 0 | 1 | Cond;

export type FlowSection = {
  i: number;
  q: number[];
  c?: Cond;
  x?: { r: [Cond, number][]; d?: number };
};

export type FlowQuestion = {
  i: number;
  t: TypeCode | `x:${string}`;
  r?: Flag;
  c?: Cond;
  di?: Flag;
  ro?: Flag;
  /** A display field that is a step of its own (`step`): 1, or 0 when set false. */
  sp?: 0 | 1;
  v?: FlowRule[];
  vo?: 0 | 1 | 2;
  p?: string;
  o?: unknown[];
  /** Option index → exclusive (1) or explicitly not (0). */
  ox?: Record<number, 0 | 1>;
  /** The logic half of `config`. Repeater `fields` are nested FlowQuestions. */
  g?: Record<string, unknown>;
};

export type FlowMap = {
  f: 1;
  id: string;
  sv: string;
  m: 0 | 1 | 2;
  k: string[];
  s: FlowSection[];
  q: FlowQuestion[];
  /** Logic settings (draft behaviour, prefill source, allowSkip…). */
  st?: Record<string, unknown>;
  /** submitAction.type — where it goes is runtime. */
  sa?: string;
};

/** Never shipped: secrets, endpoints and functions the host application supplies. */
export type QuestionRuntime = { g?: Record<string, unknown>; f?: (QuestionRuntime | null)[] };
export type RuntimePack = {
  root: Record<string, unknown>;
  items: Record<string, QuestionRuntime>;
};

export type OptionContent = { l: string; h?: string; ic?: string; x?: Record<string, unknown> };

export type QuestionContent = {
  l: string;
  lf?: 0 | 1;
  h?: string;
  hf?: 0 | 1;
  ph?: string;
  o?: OptionContent[];
  m?: Record<number, string>;
  /** The content half of `config`. Repeater `fields` hold nested QuestionContent. */
  g?: Record<string, unknown>;
  a?: string;
  ad?: string;
  lay?: unknown;
  cp?: Record<string, unknown>;
  /** Keys compile did not recognise, kept so nothing is lost. */
  x?: Record<string, unknown>;
};

/** `t` title, `d` description, `p` presentation, `x` unclassified keys. */
export type SectionContent = {
  t: string;
  d?: string;
  p?: "full" | "compact" | "hidden";
  x?: Record<string, unknown>;
};

export type ContentPack = {
  f: 1;
  id: string;
  sv: string;
  /** Root fields other than id, version and sections. Settings live here until 1c. */
  root: Record<string, unknown>;
  /** Separate maps: a section and a question may share an id. */
  sections: Record<string, SectionContent>;
  items: Record<string, QuestionContent>;
};

export type CompileReport = { unclassified: string[] };
