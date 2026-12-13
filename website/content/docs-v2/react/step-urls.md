---
title: Step URLs
description: Keep the current step in the address bar with useStepUrl, so Back, Forward and shared links work, and the engine decides what may open.
---

## useStepUrl

`useStepUrl` keeps the current step in the URL. A respondent can press Back, reload, or open a link, and land on the right step.

```ts
function useStepUrl(engine: FormEngine, options?: StepUrlOptions): void
```

```tsx
import { FormRenderer, useEngine, useStepUrl } from '@squaredr/fieldcraft/react'
import type { FormEngineSchema } from '@squaredr/fieldcraft'

const schema = {
  /* sections and fields */
} satisfies FormEngineSchema

function Signup() {
  const engine = useEngine(schema, { onSubmit: save })
  useStepUrl(engine)
  return <FormRenderer engine={engine} />
}
```

With no options it writes `?step=` and uses `window.location` and `history`. It does nothing on the server.

## What is synced

| Display mode | The URL holds |
|---|---|
| `stepped` | The current section id |
| `conversational` | The current question id |
| `classic` | Nothing. Every section is on the page at once, so there are no steps. |

## The URL is a request

The engine decides. A step named in the URL opens only if `engine.goToStep(id)` allows it:

- the respondent has reached it,
- it is still shown (a condition has not hidden it), and
- nothing between here and there has become invalid.

If the engine refuses, the URL is put back to where the respondent is. Someone who edits `?step=` to skip ahead lands on the step they were on.

You can ask the same question yourself with `engine.canGoToStep(id)`, for example to enable a link.

## History

Each move to a new step pushes a history entry. Back and Forward walk the respondent's path, and every one of them goes through the same guard. When the page first loads, a refused URL is replaced, not pushed, so Back does not return to it.

## Options

```ts
type StepUrlOptions = {
  param?: string
  read?: () => string | null
  write?: (stepId: string, how: { replace: boolean }) => void
  subscribe?: (onChange: () => void) => () => void
}
```

| Option | Does |
|---|---|
| `param` | The query parameter that holds the step id. Default `"step"`. |
| `read` | Returns the step id in the URL, or `null`. |
| `write` | Puts a step id in the URL. `replace: true` replaces the current entry; otherwise push a new one. |
| `subscribe` | Calls `onChange` when the URL changes from outside the form (Back, Forward, a link). Returns an unsubscribe function. |

To go through a router, pass `read`, `write` and `subscribe` together. They replace the default `window` handling as a set.

The options are read when the hook starts. Changing them later does not restart it; pass a different `engine` (change the component's `key`) to start over.

## Next.js App Router

```tsx
'use client'

import { useEffect, useRef } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { FormRenderer, useEngine, useStepUrl } from '@squaredr/fieldcraft/react'
import type { FormEngineSchema } from '@squaredr/fieldcraft'

const schema = {
  /* sections and fields */
} satisfies FormEngineSchema

export function SignupForm() {
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()
  const engine = useEngine(schema)

  // What the URL says right now, and who to tell when it changes.
  const current = useRef<string | null>(null)
  const listeners = useRef(new Set<() => void>())
  current.current = params.get('step')
  useEffect(() => {
    listeners.current.forEach((fn) => fn())
  }, [params])

  useStepUrl(engine, {
    read: () => current.current,
    write: (id, { replace }) => {
      const url = `${pathname}?step=${encodeURIComponent(id)}`
      if (replace) router.replace(url, { scroll: false })
      else router.push(url, { scroll: false })
    },
    subscribe: (onChange) => {
      listeners.current.add(onChange)
      return () => listeners.current.delete(onChange)
    },
  })

  return <FormRenderer engine={engine} />
}
```

Next.js tells you the URL changed by re-rendering with new search params. The effect above turns that into the `onChange` call that `subscribe` expects.

## React Router

```tsx
import { useEffect, useRef } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { FormRenderer, useEngine, useStepUrl } from '@squaredr/fieldcraft/react'
import type { FormEngineSchema } from '@squaredr/fieldcraft'

const schema = {
  /* sections and fields */
} satisfies FormEngineSchema

export function SignupForm() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const engine = useEngine(schema)

  const current = useRef<string | null>(null)
  const listeners = useRef(new Set<() => void>())
  current.current = params.get('step')
  useEffect(() => {
    listeners.current.forEach((fn) => fn())
  }, [params])

  useStepUrl(engine, {
    read: () => current.current,
    write: (id, { replace }) => navigate(`?step=${encodeURIComponent(id)}`, { replace }),
    subscribe: (onChange) => {
      listeners.current.add(onChange)
      return () => listeners.current.delete(onChange)
    },
  })

  return <FormRenderer engine={engine} />
}
```

## See also

- [Hooks](/docs/react/hooks): `useEngine` and the other hooks
- [Form](/docs/react/form-renderer): the all-in-one component
