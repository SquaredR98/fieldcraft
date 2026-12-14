---
title: Server validation
description: Validate schemas at build time and submissions at runtime using the core engine — no React required.
---

## Schema validation

The `validateSchema` function checks a schema for structural errors at build time or on your server. It catches issues that would cause runtime failures.

```ts
import { validateSchema, FormEngineSchemaError } from '@squaredr/fieldcraft'

try {
  const validSchema = validateSchema(rawSchema)
  // validSchema is typed as FormEngineSchema
} catch (error) {
  if (error instanceof FormEngineSchemaError) {
    console.error(error.message)
    // "Invalid FormEngine schema:
    //   - Duplicate question ID: "email"
    //   - Section "details" has no questions
    //   - Field "notes" is non-input type but has "required" property"
  }
}
```

### Reading the problems

`error.issues` lists each problem as a plain object, to show next to a schema editor or return from an API:

```ts
import type { SchemaIssue } from '@squaredr/fieldcraft'

// { path: ['sections', 0, 'questions', 2, 'type'],
//   message: 'Invalid input: expected string, received number',
//   code: 'invalid_type' }
error.issues.forEach((issue: SchemaIssue) => {
  console.log(issue.path.join('.'), issue.message)
})
```

`path` is empty for problems with the whole schema, such as a duplicate id (`code: 'custom'`). The shape is FieldCraft's own: in 1.x, `issues` were zod's objects, which carried extra fields.

### What it checks

| Check | Description |
|-------|-------------|
| Required properties | `id`, `version`, `title`, `sections`, `submitAction` must exist |
| Section structure | Each section needs `id`, `title`, and at least one question |
| Unique field IDs | No duplicate `id` values across the entire schema |
| Non-input validation | Structural/content fields (`info_block`, `divider`, etc.) must not have `required` or `validation` |
| Condition references | `showIf` field references must point to existing field IDs |
| Jump rule targets | `onExit.jumpTo` must reference existing section IDs |
| Option integrity | Choice-based fields must have at least one option |

### Use cases

**CI pipeline** — validate schemas in your test suite:

```ts
import { validateSchema } from '@squaredr/fieldcraft'
import schema from './schemas/contact-form.json'

test('contact form schema is valid', () => {
  expect(() => validateSchema(schema)).not.toThrow()
})
```

**API endpoint** — validate before saving to a database:

```ts
// app/api/schemas/route.ts
import { validateSchema, FormEngineSchemaError } from '@squaredr/fieldcraft'

export async function POST(req: Request) {
  const body = await req.json()

  try {
    const schema = validateSchema(body)
    await db.schemas.insert(schema)
    return Response.json({ success: true })
  } catch (error) {
    if (error instanceof FormEngineSchemaError) {
      return Response.json({ error: error.message, issues: error.issues }, { status: 400 })
    }
    throw error
  }
}
```

## Submission validation

Use `createEngine` server-side to validate submitted data against the schema:

```ts
import { createEngine } from '@squaredr/fieldcraft'
import schema from './schemas/contact-form.json'

export async function POST(req: Request) {
  const { values } = await req.json()

  // One engine per request. telemetry: false keeps the server quiet; see below.
  const engine = createEngine(schema, { telemetry: false })

  // Set submitted values
  engine.setValues(values)

  // Validate all fields
  const result = engine.validate()

  if (!result.valid) {
    return Response.json({
      error: 'Validation failed',
      errors: result.errors,
      firstErrorFieldId: result.firstErrorFieldId,
    }, { status: 422 })
  }

  // Values are valid — process the submission
  await processSubmission(values)
  return Response.json({ success: true })
}
```

This uses the same validation logic that runs in the browser — same rules, same error messages. You don't need to duplicate validation on the server.

On a server, the engine sends anonymous usage data by default (field types used, schema size; never content or answers) and says so once in the console. Pass `telemetry: false`, or set `FIELDCRAFT_TELEMETRY_ENABLED=false`, to turn it off. See [Telemetry](/docs/core-concepts/telemetry).

### Answers to a ready-made template

The templates are schemas like any other, so the same check works on the server:

```ts
import { createEngine } from '@squaredr/fieldcraft'
import { contactForm } from '@squaredr/fieldcraft/templates'

const engine = createEngine(contactForm.schema, { telemetry: false })
engine.setValues(submitted)
const { valid, errors } = engine.validate()   // errors: { fieldId: ["message", …] }
```

To see what a template asks (ids, types, the options of a choice), read `contactForm.schema.sections`; `contactForm.meta` has its name, category and counts.

## Core package — no React required

`@squaredr/fieldcraft` has zero UI dependencies. It works in any Node.js or edge runtime:

```ts
import { createEngine, validateSchema } from '@squaredr/fieldcraft'
```

Use it for:
- Server-side validation of submissions
- Schema validation in CI/CD pipelines
- Pre-processing schemas before storing in a database
- Building custom renderers for other frameworks

## Next steps

- [Adapters overview](/docs/submission/adapters-overview) — submit to HTTP, Supabase, Postgres, webhooks
- [Schema anatomy](/docs/core-concepts/schema-anatomy) — understand the full schema structure
