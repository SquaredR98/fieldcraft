---
title: The flow map format
description: Reference for the three packs compile produces (FlowMap, ContentPack, RuntimePack), the short codes, what the validators check on untrusted input, and how expand rebuilds a schema.
---

[Compiled forms](/docs/core-concepts/compiled-forms) shows how to compile a
form and run it. This page is the reference for what compile produces. Read
it if you store these packs, transform them, or accept them from the network.

`compile(schema)` returns `{ flow, content, runtime, report }`. Every piece of
the schema lands in exactly one of the three packs.

| Pack | Holds | Ships to the browser |
|------|-------|----------------------|
| `FlowMap` | Logic: ids, types, rules, conditions, jumps, option values | Yes |
| `ContentPack` | Text: labels, help, placeholders, option labels, messages | Yes, in parts |
| `RuntimePack` | Host-supplied values: secrets, endpoints, headers | No, never |

The flow map contains no human-readable text. All key names are short on
purpose, so each table below gives the meaning.

## FlowMap

| Key | Type | Meaning |
|-----|------|---------|
| `f` | `1` | Format version. The validator rejects anything else. |
| `id` | string | The form id. |
| `sv` | string | The schema `version`. Content must match it. |
| `m` | `0 \| 1 \| 2` | Display mode: 0 classic, 1 stepped, 2 conversational. |
| `k` | string[] | The id table. Every section and question id, once. |
| `s` | FlowSection[] | Sections, in order. |
| `q` | FlowQuestion[] | Questions, in section order. |
| `st` | object | Optional. The logic half of `settings` (draft behaviour, prefill source, `allowSkip`, `displayMode`). |
| `sa` | string | Optional. `submitAction.type`. Where it goes is runtime. |

Ids are not repeated across the map. Everywhere else an id is a number: an
index into `k`. A section's `q` list holds positions in the `q` array.

### FlowSection

| Key | Type | Meaning |
|-----|------|---------|
| `i` | number | Index of the section id in `k`. |
| `q` | number[] | Positions of its questions in `FlowMap.q`. |
| `c` | Cond | Optional. The section's `showIf`. |
| `x` | `{ r, d? }` | Optional. `onExit`. `r` is a list of `[Cond, target]` pairs, `d` is the default target. A target is an index into `k` and must be a section. |

### FlowQuestion

| Key | Type | Meaning |
|-----|------|---------|
| `i` | number | Index of the question id in `k`. |
| `t` | string | Type code, or `x:name` for a custom type. |
| `r`, `di`, `ro` | Flag | `required`, `disabled`, `readonly`. A flag is `1`, `0` or a condition. |
| `c` | Cond | `showIf`. |
| `sp` | `0 \| 1` | `step`. 1 for true, 0 for false. |
| `v` | FlowRule[] | `validation`. |
| `vo` | `0 \| 1 \| 2` | `validateOn`: 0 blur, 1 change, 2 submit. |
| `p` | string | `prefillKey`. |
| `o` | unknown[] | Option values only. Labels are in the content pack. |
| `ox` | object | Option index to `1` (exclusive) or `0` (explicitly not). |
| `g` | object | The logic half of `config`. A repeater's `fields` are nested FlowQuestions. |

Only the keys that were set appear.

### Conditions and rules

A condition is an array.

| Form | Meaning |
|------|---------|
| `[field, op]` | Leaf with no value. `field` is an index into `k`. |
| `[field, op, value]` | Leaf with a value. |
| `["&" \| "\|" \| "*", Cond[]]` | Group. `&` is AND, `\|` is OR, `*` is a group with no `combine` set. |

A rule is positional: `[code, ...args]`, for example `["mn", 18]`. When a rule
has `applyIf`, `severity` or extra keys, it becomes an object instead.

| Key | Meaning |
|-----|---------|
| `r` | Rule code. |
| `a` | Positional arguments. |
| `if` | `applyIf`, as a condition. |
| `sv` | `severity`: 0 error, 1 warning, 2 info. |
| `e` | Keys compile did not recognise, kept as they were. |

Rule arguments follow a fixed order per rule type. A missing value in the
middle travels as `null`, and trailing `null`s are dropped. A rule's
`message` is not in the flow map. It is in the content pack.

## ContentPack

| Key | Type | Meaning |
|-----|------|---------|
| `f` | `1` | Format version. |
| `id`, `sv` | string | Must equal the flow map's `id` and `sv`. |
| `root` | object | Root fields other than `id`, `version` and `sections`, plus the text halves of `settings` and `submitAction`. |
| `sections` | object | Section id to `SectionContent`. |
| `items` | object | Question id to `QuestionContent`. |

Sections and questions are separate maps because a section and a question may
share an id.

**SectionContent**

| Key | Meaning |
|-----|---------|
| `t` | `title`. |
| `d` | `description`. |
| `p` | `presentation`: `full`, `compact` or `hidden`. |
| `x` | Unclassified keys. |

**QuestionContent**

| Key | Meaning |
|-----|---------|
| `l` | `label`. |
| `lf`, `hf` | `labelFormat`, `helpTextFormat`: 0 plain, 1 markdown. |
| `h` | `helpText`. |
| `ph` | `placeholder`. |
| `o` | Option content, in option order: `l` label, `h` help text, `ic` icon, `x` other keys. |
| `m` | Validation messages by rule position. |
| `g` | The content half of `config`. |
| `a`, `ad` | `ariaLabel`, `ariaDescription`. |
| `lay` | `layout`. |
| `cp` | `customProps`. |
| `x` | Keys compile did not recognise. |

## RuntimePack

| Key | Type | Meaning |
|-----|------|---------|
| `root` | object | The runtime halves of `settings` and `submitAction`: `serverUrl`, `prefill.transform`, `url`, `method`, `headers`. |
| `items` | object | Question id to `{ g?, f? }`. `g` holds runtime config such as `uploadUrl`, `slotsUrl`, `apiKey`, `publicKey`, `serverUrl`. `f` is the same shape for a repeater's nested fields. |

Compile writes this pack, and you decide where it lives. Serve it nowhere.
`expand` without it simply leaves those fields out.

## Anything compile does not recognise

Compile keeps unknown keys instead of dropping them. They go to the `x` key
of the content (or, for rules, the `e` key of the rule). Each one is also
listed in `report.unclassified` as a path such as `questions.age.myKey`.

Each field type has a fixed list of config keys that are logic and keys that
are runtime. Every other config key is treated as content.

## Short codes

The code tables are exported, so you can read a stored map without a lookup
sheet.

| Export | Maps |
|--------|------|
| `TYPE_CODES`, `TYPE_NAMES` | Field type to two-letter code and back, for example `short_text` is `st`. |
| `OP_CODES`, `OP_NAMES` | Condition operator to code and back, for example `eq` is `=`, `between` is `..`. |
| `RULE_CODES`, `RULE_NAMES` | Validation rule type to code and back, for example `required` is `rq`, `email` is `@`. |

A type, operator or rule with no code is a custom one. Compile writes it as
`x:` followed by its name, and `expand` strips the prefix. Codes are
published with the format version. Adding one is a minor change. Changing one
means a new format version.

## Validating untrusted input

A flow map or content pack fetched over the network is untrusted. Check it
before you hand it to the engine.

```ts
import { validateFlow, validateContent } from "@squaredr/fieldcraft";

const checked = validateFlow(json);
if (!checked.ok) {
  console.error(checked.errors); // readable paths, e.g. "q[3].v[0]: unknown rule \"zz\""
  return;
}
const content = validateContent(contentJson, checked.flow);
```

| Function | Returns |
|----------|---------|
| `validateFlow(input)` | `{ ok: true, flow }` or `{ ok: false, errors }` |
| `validateContent(input, flow)` | `{ ok: true, content }` or `{ ok: false, errors }` |

Both never throw, whatever you give them.

### What validateFlow checks

- The input is an object, within the size and depth limits below.
- No object contains the keys `__proto__`, `constructor` or `prototype`.
- `f` is 1. `id` and `sv` are non-empty strings. `m` is 0, 1 or 2.
- `k` is an array of non-empty, unique strings.
- Every id index is in range. A condition's field is a question, and a jump
  target is a section.
- Type, operator and rule codes are known, or are custom (`x:` plus a name).
- Flags are `0`, `1` or a condition. `vo` and `sv` are 0, 1 or 2.
- Rule arguments, option values and config values have the types the engine
  relies on.
- `ox` indexes exist among the options.
- Every question belongs to exactly one section.

### What validateContent checks

- The input is an object, within the same limits and with the same forbidden
  keys.
- `f` is 1. `id` and `sv` match the flow map you pass in.
- Every key in `sections` and `items` is an id in the flow map.
- Each section has a string `t`. Each item has a string `l`. A section's `p`
  is `full`, `compact` or `hidden`.

Content may be partial. The lean path loads it one step at a time, and a
partial pack passes.

### LIMITS

`LIMITS` is exported.

| Limit | Value | Stops |
|-------|-------|-------|
| `maxNodes` | 200,000 | Memory blow-ups. The count is every value in the input. |
| `maxDepth` | 32 | Stack overflows from nested conditions or repeaters. |
| `maxErrors` | 50 | A large bad input flooding the caller with messages. |

The size scan is iterative, not recursive, so deeply nested input cannot
overflow the stack. Error paths are only built for the first few levels, so a
hostile input cannot make reporting slow.

## Going back to a schema

| Function | Signature | Result |
|----------|-----------|--------|
| `expand` | `expand(flow, content?, runtime?)` | The authoring schema, rebuilt from whichever packs you pass. |
| `decode` | `decode(flow)` | `expand(flow)`: the engine's view, with logic and no text. |

```ts
import { compile, expand } from "@squaredr/fieldcraft";

const { flow, content, runtime } = compile(schema);

const full = expand(flow, content, runtime); // the original schema
const noSecrets = expand(flow, content); // runtime-only fields absent
const logicOnly = expand(flow); // labels are empty strings
```

`content` may be partial. Anything missing comes back as an empty label or
title. `expand` also skips the forbidden keys when it merges parts, so a
hostile `__proto__` in content cannot change a prototype even if you did not
validate first.

`firstStepContent(flow, content)` returns the slice of content a form needs to
render its first step. That is everything in classic mode, the first section
in stepped mode, and the first question in conversational mode.

## The round-trip guarantee

`expand(flow, content, runtime)` returns a schema equal to the one you
compiled. The test suite asserts this with a deep equality check for:

- every bundled template,
- every bundled scenario,
- a fixture that exercises each encoding path, including custom types,
  custom operators, nested conditions, rule severity, option exclusivity and
  unknown keys.

The split is also asserted from the other side: the fixture's text markers
never appear in the serialised flow map.

The guarantee covers all three packs together. Drop the runtime pack and you
get the schema without its host-supplied fields. Drop the content and you
get the schema without its text.

`compile` runs the same schema check as `createEngine` first, and throws
`FormEngineSchemaError` for a schema the engine would reject. Pass
`{ validate: false }` only from a tool that has just validated the schema.
