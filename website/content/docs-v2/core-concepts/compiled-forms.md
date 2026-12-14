---
title: Compiled forms
description: Split a schema into its logic and its text, run the logic with the lean engine, and fetch each step's text only when the respondent reaches it.
---

A schema holds two kinds of thing: the **logic** (ids, types, rules,
conditions, jumps) and the **text** (labels, help, options, messages). For a
long form, or one whose wording you keep on your server, compile it once and
ship them apart: the browser gets the small logic up front and fetches each
step's text as the respondent reaches it.

## Compile

Where forms are written (a build step, your server):

```ts
import { compile } from '@squaredr/fieldcraft'

const { flow, content, runtime } = compile(schema)
```

| Part | What it holds | Where it goes |
|---|---|---|
| `flow` (`FlowMap`) | ids, types, rules, conditions, jumps: everything the engine decides with | to the browser, with your app or fetched at start |
| `content` (`ContentPack`) | every label, help text, option, message | stays on your server; served a step at a time |
| `runtime` (`RuntimePack`) | what belongs in neither: endpoints, secrets, functions | stays on your server |

`compile` checks the schema first and keeps it exact: expanding the parts
gives back the same schema.

## Run it

```tsx
import { FormRenderer, useEngine } from '@squaredr/fieldcraft/react'
import type { FlowMap } from '@squaredr/fieldcraft/lean'

export function Intake({ flow }: { flow: FlowMap }) {
  const engine = useEngine(
    { flow },
    {
      loadContent: (ids) =>
        fetch(`/api/content?ids=${ids.join(',')}`).then((r) => r.json()),
    },
  )
  return <FormRenderer engine={engine} />
}
```

A flow you load from a JSON file or a request is typed loosely (its strings
widen to `string`); assert it as `FlowMap`. That is safe: the lean engine
checks a flow as untrusted input before running it, and throws
`FlowInputError` if it is not one.

Without React, `createFlowEngine({ flow }, { loadContent })` from
`@squaredr/fieldcraft/lean` does the same. `/lean` has no compiler and no
`zod`, so it is the smaller download.

## The content endpoint

`loadContent(ids)` is called with the **section and question ids** whose text
is needed: the current step's and, unless `prefetch: false`, the steps it can
lead to, in one call. It never asks for an id twice. It must resolve to a
`ContentPack` holding those ids (more is fine, fewer fails). The simplest
server returns the compiled pack, filtered:

```ts
import type { ContentPack } from '@squaredr/fieldcraft/lean'

export function packFor(content: ContentPack, ids: string[]): ContentPack {
  const want = new Set(ids)
  const only = <T,>(map: Record<string, T>) =>
    Object.fromEntries(Object.entries(map).filter(([id]) => want.has(id)))
  return { ...content, sections: only(content.sections), items: only(content.items) }
}

// GET /api/content?ids=about,name,email
// → Response.json(packFor(content, ids))
```

A failed request is retried (`retry: { attempts: 2, delayMs: 500 }`,
doubling); while a step's text is loading the form shows its skeleton, and if
loading fails, a Retry button. `useContentStatus(engine)` gives the same
status for your own UI. To show the first step at once, send its text with
the page: `firstStepContent(flow, content)` from `/lean` returns just that
part, to pass as `{ flow, content }`.
