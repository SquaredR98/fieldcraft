---
title: Installation
description: One package holds the engine and the React renderer. Install only what you use — engine-only installs pull in nothing but zod.
---

## Add the package

`@squaredr/fieldcraft` is one package with several entry points. For forms in React, install it with React and the two libraries the renderer draws with:

```bash
pnpm add @squaredr/fieldcraft react react-dom radix-ui dompurify
```

```bash
npm install @squaredr/fieldcraft react react-dom radix-ui dompurify
```

```bash
yarn add @squaredr/fieldcraft react react-dom radix-ui dompurify
```

Then import the stylesheet once, for example in your root layout:

```ts
import '@squaredr/fieldcraft/react/styles.css'
```

`react`, `react-dom`, `radix-ui` and `dompurify` are **optional peer dependencies**: the package never installs them for you, and an app that already uses Radix or shadcn/ui shares its copy.

## Engine only

Validating on a server, running forms in a worker, or writing your own renderer? Install just the package:

```bash
pnpm add @squaredr/fieldcraft
```

The engine entries never import React, so they are safe in server code. Its one dependency is zod.

## Entry points

| Import | What it is | Needs |
|---|---|---|
| `@squaredr/fieldcraft` | The engine, the schema validator and the flow-map compiler | zod (installed with it) |
| `@squaredr/fieldcraft/lean` | The engine only, for running a compiled flow map in the browser | nothing |
| `@squaredr/fieldcraft/react` | Hooks and components that draw an engine | react, react-dom, radix-ui, dompurify |
| `@squaredr/fieldcraft/react/styles.css` | The renderer's stylesheet | — |

`/react` is marked `"use client"`; the engine entries are not.

## Requirements

| Requirement | Supported |
|---|---|
| React | 18 · 19 |
| Node (build only) | ≥ 18 |
| Rendering | SSR · SPA · React Server Components (the form itself is a client component) |

## Other packages

One package, MIT-licensed, with these parts:

| Import | What it gives you | Needs |
|---|---|---|
| `@squaredr/fieldcraft` | The engine: schema types, `createEngine`, validation, conditions, drafts, prefill | `zod` (installed with it) |
| `@squaredr/fieldcraft/lean` | The engine running on a compiled flow map, loading each step's text on demand | — |
| `@squaredr/fieldcraft/react` | `<FormRenderer>`, hooks, layouts, slots, messages | `react`, `react-dom`, `radix-ui`, `dompurify` |
| `@squaredr/fieldcraft/react/fields` | The field components, to use or wrap in your own | as `/react` |
| `@squaredr/fieldcraft/react/messages` | `useMessages`, the default text | as `/react` |
| `@squaredr/fieldcraft/react/styles.css` | The stylesheet | — |
| `@squaredr/fieldcraft/data` | Reference lists: countries, timezones, address formats | — |
| `@squaredr/fieldcraft/adapters` | Postgres, Supabase and webhook adapters (or `/adapters/postgres`, `/adapters/supabase`, `/adapters/webhook`) | that adapter's database client |
| `@squaredr/fieldcraft/templates` | 16 ready-made form schemas in 5 categories | — |

Everything after `@squaredr/fieldcraft` is optional: an app downloads only what it imports. `@squaredr/fieldcraft-pro` (visual builder, theme editor, response viewer) is a separate, commercial package.

## Bundle size

A form's field types and layout pieces load only when it uses them, as
separate chunks. The first chunk still holds the renderer, React and the
Radix parts it uses, so Vite and other bundlers may warn that a chunk is over
500 kB: that limit is measured before compression, and the warning is
expected. Silence it with `build.chunkSizeWarningLimit`. Avoid a
`manualChunks` rule that puts all of `@squaredr/fieldcraft` in one chunk: it
would merge the field types that otherwise load on demand.

## Verify the install

The engine validates a schema when it is created. The quickest check is a minimal form:

```tsx title="app/test/page.tsx"
'use client'

import type { FormEngineSchema } from '@squaredr/fieldcraft'
import { Form } from '@squaredr/fieldcraft/react'
import '@squaredr/fieldcraft/react/styles.css'

const schema: FormEngineSchema = {
  id: 'install-test',
  version: '1.0.0',
  title: 'Install test',
  sections: [
    {
      id: 'main',
      title: 'Quick check',
      questions: [{ id: 'name', type: 'short_text', label: 'Your name', required: true }],
    },
  ],
  submitAction: { type: 'callback' },
}

export default function TestPage() {
  return <Form schema={schema} onSubmit={(response) => console.log('Submitted:', response)} />
}
```

If a text input and a submit button appear, the install works. An invalid schema throws `FormEngineSchemaError` with a message saying what is wrong; it never fails silently.

## TypeScript

Types ship with the package. Schema and engine types come from the main entry:

```ts
import type { FormEngineSchema, FormEngine } from '@squaredr/fieldcraft'
```

## Coming from 1.x

1.x was two packages, `@squaredr/fieldcraft-core` and `@squaredr/fieldcraft-react`. Both are now this one package. See [Migrating from 1.x](/docs/migrating-from-1x).

## Next steps

Build your first real form in [Your first form](/docs/getting-started/your-first-form), or read [Schema anatomy](/docs/core-concepts/schema-anatomy) for the full schema structure.
