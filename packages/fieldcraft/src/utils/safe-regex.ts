// Regexes from a schema (pattern rules, `matches` conditions) run against
// answers. A repeated group whose content can end in an open-ended repeat,
// such as (a+)+ or (\w+\s?)+, can take exponential time on a short answer
// that almost matches. Those are refused; a fixed character ending each
// repeat, as in ([a-z]+\.)+, leaves one way to split the text and is allowed.
// A heuristic: it catches the common shape, not every slow regex.

/** Answers longer than this are not tested against a schema regex. */
export const MAX_REGEX_INPUT = 10_000;

type Atom = { optional: boolean; unbounded: boolean; inner?: Atom[][] };

/** Parses the quantifier at `i`, if any; returns it and the index after it. */
function quantifier(
  source: string,
  i: number,
): { min: number; unbounded: boolean; end: number } | null {
  const c = source[i];
  let q: { min: number; unbounded: boolean; end: number } | null = null;
  if (c === "*") q = { min: 0, unbounded: true, end: i + 1 };
  else if (c === "+") q = { min: 1, unbounded: true, end: i + 1 };
  else if (c === "?") q = { min: 0, unbounded: false, end: i + 1 };
  else if (c === "{") {
    const m = /^\{(\d+)(,(\d*))?\}/.exec(source.slice(i));
    if (m) {
      q = { min: Number(m[1]), unbounded: m[2] !== undefined && m[3] === "", end: i + m[0].length };
    }
  }
  if (q && source[q.end] === "?") q.end += 1; // lazy
  return q;
}

/** Parses alternatives up to a closing ")" (or the end); returns them and the index after. */
function parse(source: string, start: number): { branches: Atom[][]; end: number } {
  const branches: Atom[][] = [[]];
  let i = start;
  while (i < source.length) {
    const c = source[i];
    if (c === ")") return { branches, end: i + 1 };
    if (c === "|") {
      branches.push([]);
      i += 1;
      continue;
    }
    let atom: Atom;
    if (c === "\\") {
      atom = { optional: false, unbounded: false };
      i += 2;
    } else if (c === "[") {
      let j = i + 1;
      if (source[j] === "^") j += 1;
      if (source[j] === "]") j += 1;
      while (j < source.length && source[j] !== "]") j += source[j] === "\\" ? 2 : 1;
      atom = { optional: false, unbounded: false };
      i = j + 1;
    } else if (c === "(") {
      let j = i + 1;
      const prefix = /^\?(?::|=|!|<=|<!|<[A-Za-z_$][\w$]*>)/.exec(source.slice(j));
      if (prefix) j += prefix[0].length;
      const group = parse(source, j);
      atom = { optional: false, unbounded: false, inner: group.branches };
      i = group.end;
    } else {
      atom = { optional: false, unbounded: false };
      i += 1;
    }
    const q = quantifier(source, i);
    if (q) {
      atom.optional = q.min === 0;
      atom.unbounded = q.unbounded;
      i = q.end;
    }
    branches[branches.length - 1]!.push(atom);
  }
  return { branches, end: i };
}

/** Whether some branch can end in an open-ended repeat (optional atoms after it may be absent). */
function endsInRepeat(branches: Atom[][]): boolean {
  return branches.some((branch) => {
    for (let k = branch.length - 1; k >= 0; k--) {
      const atom = branch[k]!;
      if (atom.unbounded || (atom.inner && endsInRepeat(atom.inner))) return true;
      if (!atom.optional) return false;
    }
    return false;
  });
}

function nested(branches: Atom[][]): boolean {
  return branches.some((branch) =>
    branch.some(
      (atom) =>
        atom.inner !== undefined &&
        ((atom.unbounded && endsInRepeat(atom.inner)) || nested(atom.inner)),
    ),
  );
}

/** True when the regex repeats a group whose content can end in an open-ended repeat. */
export function hasNestedRepeat(source: string): boolean {
  return nested(parse(source, 0).branches);
}

const compiled = new Map<string, RegExp | null>();

/**
 * Tests a schema regex against an answer, refusing (false) a regex with a
 * nested repeat, an invalid one, and an answer longer than MAX_REGEX_INPUT.
 */
export function testSchemaRegex(source: string, flags: string | undefined, input: string): boolean {
  if (input.length > MAX_REGEX_INPUT) return false;
  const key = `${flags ?? ""}/${source}`;
  if (!compiled.has(key)) {
    let re: RegExp | null = null;
    if (!hasNestedRepeat(source)) {
      try {
        re = new RegExp(source, flags);
      } catch {
        re = null;
      }
    }
    if (compiled.size > 500) compiled.clear();
    compiled.set(key, re);
  }
  const re = compiled.get(key);
  if (!re) return false;
  re.lastIndex = 0;
  return re.test(input);
}
