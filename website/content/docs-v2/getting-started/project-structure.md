---
title: Project structure
description: What each import gives you, and how to lay out schemas, adapters and custom fields in your own project.
---

## What you import

`@squaredr/fieldcraft` is one package. The engine has no UI dependencies; the React renderer, adapters, templates and reference data are subpaths you import only if you use them:

| Import | What it gives you | Needs |
|---|---|---|
| `@squaredr/fieldcraft` | The engine: schema types, `createEngine`, validation, conditions, drafts, prefill, the flow-map compiler | `zod` (installed with it) |
| `@squaredr/fieldcraft/lean` | The engine running on a compiled flow map, loading each step's text on demand | nothing |
| `@squaredr/fieldcraft/react` | `<Form>`, `<FormRenderer>`, hooks, layouts, slots | `react`, `react-dom`, `radix-ui`, `dompurify` |
| `@squaredr/fieldcraft/react/fields` | The field components, to use or wrap in your own | as `/react` |
| `@squaredr/fieldcraft/react/messages` | `useMessages`, the default text | as `/react` |
| `@squaredr/fieldcraft/react/styles.css` | The stylesheet | nothing |
| `@squaredr/fieldcraft/data` | Reference lists: `COUNTRIES`, `TIMEZONES`, `ADDRESS_FORMATS` | nothing |
| `@squaredr/fieldcraft/adapters/postgres`, `/adapters/supabase`, `/adapters/webhook` | One adapter per subpath, so an app installs only its own database client | that adapter's database client |
| `@squaredr/fieldcraft/templates` | 16 ready-made form schemas in 5 categories | nothing |

An app downloads only what it imports. The engine entries never import React, so they are safe on a server. `@squaredr/fieldcraft-pro` (visual builder, theme editor, response viewer) is a separate, commercial package.

## Recommended project structure

```
your-app/
├── schemas/                     # Form schemas (TypeScript or JSON)
│   ├── contact-form.ts
│   ├── patient-intake.ts
│   └── employee-survey.json
├── components/
│   └── forms/
│       ├── custom-fields/       # Your own field components
│       │   └── PainScaleField.tsx
│       └── FormPage.tsx         # Client component that renders <Form>
├── lib/
│   └── adapters.ts              # Where responses go
└── app/
    └── forms/
        └── [id]/
            └── page.tsx         # Loads a schema, renders FormPage
```

## Schema files

A schema is a plain object, so it can live in a TypeScript file or in JSON, such as a database row or a CMS entry.

**TypeScript**, for schemas that ship with the app. `satisfies` checks the schema against the type and keeps its literal values:

```ts title="schemas/contact-form.ts"
import type { FormEngineSchema } from '@squaredr/fieldcraft'

export const contactFormSchema = {
  id: 'contact-form',
  version: '1.0.0',
  title: 'Contact Us',
  submitAction: { type: 'callback' },
  sections: [
    {
      id: 'about',
      title: 'About you',
      questions: [
        { id: 'name', type: 'short_text', label: 'Your name', required: true },
      ],
    },
  ],
} satisfies FormEngineSchema
```

**JSON**, for schemas loaded at run time:

```json title="schemas/employee-survey.json"
{
  "id": "employee-survey",
  "version": "1.0.0",
  "title": "Employee survey",
  "submitAction": { "type": "callback" },
  "sections": [
    {
      "id": "about",
      "title": "About you",
      "questions": [
        { "id": "role", "type": "short_text", "label": "Your role" }
      ]
    }
  ]
}
```

Every schema needs `id`, `version`, `title`, `sections` and `submitAction`. The engine checks a schema before it draws anything; see [Schema anatomy](/docs/core-concepts/schema-anatomy). A JSON file has no type to check against, so a mistake shows up there, as an error naming the problem, not in your editor.

## Adapter setup

The browser sends each response to your own endpoint; the database and
webhook adapters run there, on your server, where their secrets live:

```ts title="lib/adapters.ts"
import { createHttpAdapter } from '@squaredr/fieldcraft'

// Browser-safe: no secret, just your own endpoint.
export const httpAdapter = createHttpAdapter({
  url: '/api/submissions',
  method: 'POST',
})
```

```ts title="lib/server-adapters.ts"
// Server only: never import this file from a client component.
import { createSupabaseAdapter } from '@squaredr/fieldcraft/adapters/supabase'
import { supabase } from './supabase-server'

export const supabaseAdapter = createSupabaseAdapter({
  client: supabase,
  table: 'form_submissions',
})
```

Anything a client component imports ships to the browser, including an
adapter's `headers`, keys and clients, so keep secrets in the server file.

Then pass the browser-safe adapter to the form, and call the server adapters
from `/api/submissions`:

```tsx
<Form schema={schema} adapters={[httpAdapter]} />
```

See [Where adapters run](/docs/submission/adapters-overview#where-adapters-run).

## Custom field types

Put your own field components together in `components/forms/custom-fields/` and pass them by type name:

```tsx title="components/forms/FormPage.tsx"
'use client'

import { Form } from '@squaredr/fieldcraft/react'
import '@squaredr/fieldcraft/react/styles.css'
import { PainScaleField } from './custom-fields/PainScaleField'

export function FormPage({ schema }) {
  return <Form schema={schema} components={{ pain_scale: PainScaleField }} />
}
```

`components` is merged over the built-in fields, so pass only yours. Do not spread `defaultRegistry` into it: that loads every built-in field up front instead of only the ones the form uses. See [Custom field types](/docs/react/custom-field-types).

## Next steps

- [Your first form](/docs/getting-started/your-first-form): build one from an empty file
- [Schema anatomy](/docs/core-concepts/schema-anatomy): every property of the schema
- [Custom field types](/docs/react/custom-field-types): build your own field components
- [Adapters overview](/docs/submission/adapters-overview): configure submission targets
