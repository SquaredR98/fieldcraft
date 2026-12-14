---
title: Introduction
description: FieldCraft is a schema-driven form engine for React. Define a form once in JSON — sections, fields, conditions, validation, scoring — and the renderer builds it.
---

## What FieldCraft does

You write a JSON schema that describes a form — its fields, sections, validation rules, conditional logic, and submission behaviour. FieldCraft reads that schema and renders a fully functional form with zero imperative code. If the term is new to you, [what is a form engine?](/form-engine) covers the idea and when it is the wrong tool.

```tsx title="IntakeForm.tsx"
import { Form, type FormEngineSchema } from '@squaredr/fieldcraft/react'
import '@squaredr/fieldcraft/react/styles.css'

const schema = {
  id: 'intake',
  version: '1.0.0',
  title: 'Patient intake',
  submitAction: { type: 'callback' },
  settings: { displayMode: 'stepped' },
  sections: [
    {
      id: 'you',
      title: 'About you',
      questions: [{ id: 'name', type: 'short_text', label: 'Full name', required: true }],
    },
  ],
} satisfies FormEngineSchema

export function IntakeForm() {
  return (
    <Form
      schema={schema}
      onSubmit={async (response) => {
        await fetch('/api/intake', { method: 'POST', body: JSON.stringify(response) })
      }}
    />
  )
}
```

`satisfies FormEngineSchema` keeps the literal types (`'callback'`, `'short_text'`) that a plain `const` would widen to `string`.

The schema drives everything: which fields appear, when they appear, how they validate, what happens when the user submits. You never write `onChange` handlers, manage form state, or wire up validation manually.

## Architecture

One package, in layers; an app downloads only the layers it imports.

| Layer | Import | What it does |
|-------|--------|-------------|
| Engine | `@squaredr/fieldcraft` | Schema checking, state, conditions, validation, expressions, navigation, drafts. No UI, no React. |
| React | `@squaredr/fieldcraft/react` | `<Form>` and `<FormRenderer>`, 44 field types (34 inputs and 10 that only display), layouts, slots, hooks, theming. |

The engine is framework-agnostic. You could build a Vue or Svelte renderer on top of it — the engine API is the same. React is the official renderer that ships with the project.

## What the engine handles

| Concern | How it works |
|---------|-------------|
| **Conditional visibility** | Any field or section can declare `showIf` — a condition expression evaluated against current form values. Hidden fields are excluded from validation and submission. |
| **Validation** | 21 rule types: required, min, max, minLength, maxLength, pattern, email, phone, url, date, fileSize, fileType, integer, positiveNumber, alphanumeric, noSpecialChars, minItems, maxItems, compareToField, and `custom` / `async` for your own validators. Conditional validation with `applyIf` and severity levels. Validation runs as each answer changes, when leaving a step, and on submit. |
| **Multi-step navigation** | Sections become steps. The engine tracks which sections are visible, which have been visited, and whether the current section is valid before allowing forward navigation. |
| **Computed fields** | Expressions like `{price} * {quantity}` are parsed and evaluated safely — no `eval()`. Aggregate functions (SUM, AVG, COUNT, MIN, MAX) work across repeater rows. Dependencies are tracked so computed fields update when their inputs change. |
| **Draft persistence** | In a browser, answers survive a reload with no setup: the draft saves a second after each change, and the next visit offers Resume or Start over. Stored in localStorage, or on a server through a draft adapter. See [Drafts and prefill](/docs/submission/drafts-and-prefill). |
| **Schema validation at boot** | A malformed schema throws `FormEngineSchemaError` at engine creation time — not on the user's first keystroke. Duplicate field IDs, invalid conditions, and missing required properties are caught before rendering. |
| **Scoring** | Fields can carry numeric scores. The engine aggregates them and maps totals to named ranges (e.g., "Low risk", "Medium risk", "High risk"). |
| **Submission pipeline** | Responses go through adapters — HTTP, Supabase, Postgres, webhooks — with retry logic, HMAC signing, and field-level encryption. |

## Packages at a glance

| Import | What it gives you | Needs |
|---|---|---|
| `@squaredr/fieldcraft` | The engine: schema types, `createEngine`, validation, conditions, drafts, prefill | `zod` (installed with it) |
| `@squaredr/fieldcraft/lean` | The engine running on a compiled flow map, loading each step's text on demand | — |
| `@squaredr/fieldcraft/react` | `<Form>`, `<FormRenderer>`, hooks, layouts, slots, messages | `react`, `react-dom`, `radix-ui`, `dompurify` |
| `@squaredr/fieldcraft/react/fields` | The field components, to use or wrap in your own | as `/react` |
| `@squaredr/fieldcraft/react/messages` | `useMessages`, the default text | as `/react` |
| `@squaredr/fieldcraft/react/styles.css` | The stylesheet | — |
| `@squaredr/fieldcraft/data` | Reference lists: countries, timezones, address formats | — |
| `@squaredr/fieldcraft/adapters/postgres`, `/adapters/supabase`, `/adapters/webhook` | One adapter per subpath, so an app installs only its own database client | that adapter's database client |
| `@squaredr/fieldcraft/templates` | 16 ready-made form schemas in 5 categories | — |

Everything after `@squaredr/fieldcraft` is optional: an app downloads only what it imports. `@squaredr/fieldcraft-pro` (visual builder, theme editor, response viewer) is a separate, commercial package.

## Next steps

If you want to start building immediately, go to [Installation](/docs/getting-started/installation).

If you want to understand the schema format first, start with [Schema anatomy](/docs/core-concepts/schema-anatomy).

If you already have FieldCraft installed and want a guided walkthrough, try [Your first form](/docs/getting-started/your-first-form).
