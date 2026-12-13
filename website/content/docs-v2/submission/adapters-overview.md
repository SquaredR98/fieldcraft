---
title: Adapters overview
description: Four adapter types — Submit, Draft, Schema, Analytics — plus built-in implementations for HTTP, Supabase, Postgres, and webhooks.
---

## Adapter types

| Adapter | Purpose | Interface |
|---------|---------|-----------|
| **SubmitAdapter** | Send form responses to a backend | `submit(response)`, `onError?(error)` |
| **DraftAdapter** | Save/load/delete draft state | `save(draft)`, `load(schemaId, token)`, `delete(schemaId, token)` |
| **SchemaAdapter** | CRUD for schema storage | `save(schema)`, `load(id)`, `delete(id)`, `list(params)` |
| **AnalyticsAdapter** | Track form interactions | `trackView()`, `trackStart()`, `trackFieldInteraction()`, `trackSubmit()`, `trackAbandon()` |

## Submit adapters

### HTTP adapter

Built into `@squaredr/fieldcraft`:

```ts
import { createHttpAdapter } from '@squaredr/fieldcraft'

const adapter = createHttpAdapter({
  url: 'https://api.example.com/submissions',
  method: 'POST',
  headers: {
    'Authorization': 'Bearer your-token',
    'Content-Type': 'application/json',
  },
  timeout: 30000,       // 30 seconds (default)
  retries: 3,           // Retries on 5xx or network errors (default)
  transform: (response) => ({
    // Optional: reshape the payload before sending
    form_id: response.schemaId,
    data: response.values,
  }),
})
```

### Supabase adapter

From `@squaredr/fieldcraft/adapters/supabase` (each adapter has its own subpath, so an app installs and bundles only the database client it uses; `@squaredr/fieldcraft/adapters` has all three, and so needs every adapter's client, so prefer the subpath):

```ts
import { createSupabaseAdapter } from '@squaredr/fieldcraft/adapters/supabase'
import { supabase } from './supabase'

const adapter = createSupabaseAdapter({
  client: supabase,
  table: 'form_submissions',              // Default: 'form_submissions'
  encryptFields: ['ssn', 'date_of_birth'], // Fields to encrypt at rest
  encryptionKey: process.env.ENCRYPTION_KEY!,
})
```

### Postgres adapter

Install its database libraries first: `npm i postgres drizzle-orm @paralleldrive/cuid2`
(they are optional peers of `@squaredr/fieldcraft`, so an app that does not use
Postgres never installs them). Drizzle's own type files need
`"skipLibCheck": true` in your `tsconfig.json`; without it, `tsc` reports
errors inside `drizzle-orm` itself. The Supabase adapters need
`@supabase/supabase-js`; the webhook adapter needs nothing.

```ts
import { createPostgresAdapter } from '@squaredr/fieldcraft/adapters/postgres'

const adapter = createPostgresAdapter({
  connectionString: process.env.DATABASE_URL!,
  table: 'submissions',
  encryptFields: ['ssn'],
  encryptionKey: process.env.ENCRYPTION_KEY!,
  ssl: true,
})
```

### Webhook adapter

```ts
import { createWebhookAdapter } from '@squaredr/fieldcraft/adapters/webhook'

const adapter = createWebhookAdapter({
  url: 'https://hooks.example.com/form-submit',
  secret: process.env.WEBHOOK_SECRET!,    // HMAC-SHA256 signing
  retries: 3,
  retryDelayMs: 1000,
  retryBackoff: 'exponential',            // 'linear' | 'exponential'
  timeoutMs: 10000,
  headers: { 'X-Source': 'fieldcraft' },
  onRetry: (attempt, error) => {
    console.log(`Webhook retry ${attempt}: ${error.message}`)
  },
})
```

The webhook adapter signs the payload with HMAC-SHA256. Verify the signature on your server:

```ts
import { timingSafeEqual } from 'node:crypto'
import { signPayload } from '@squaredr/fieldcraft/adapters/webhook'

// On your webhook endpoint. Sign the raw body exactly as received:
// re-serialising parsed JSON can change the bytes.
const header = req.headers['x-fieldcraft-signature'] ?? ''        // "sha256=<hex>"
const expected = `sha256=${signPayload(rawBody, process.env.WEBHOOK_SECRET!)}`
const valid =
  header.length === expected.length && timingSafeEqual(Buffer.from(header), Buffer.from(expected))
```

Each request also carries `x-fieldcraft-event` (`submit`) and `x-fieldcraft-timestamp` (ISO 8601). `createWebhookAdapter(...).submit()` resolves with nothing and throws on failure; `engine.submit()` gives the result for every adapter.

## Multiple adapters

Pass an array to run multiple adapters in parallel:

```tsx
<Form
  schema={schema}
  adapters={[httpAdapter, supabaseAdapter, webhookAdapter]}
  onSubmit={handleSubmit}
/>
```

Each adapter runs independently. If one fails, the others still execute. The `SubmitResult` reports per-adapter success:

```ts
type SubmitResult = {
  success: boolean
  adapterResults: Array<{
    adapterName: string
    success: boolean
    error?: string
  }>
}
```

## Building a custom adapter

Implement the `SubmitAdapter` interface:

```ts
import type { SubmitAdapter, FormResponse } from '@squaredr/fieldcraft'

const slackAdapter: SubmitAdapter = {
  name: 'slack',
  async submit(response: FormResponse) {
    await fetch(process.env.SLACK_WEBHOOK_URL!, {
      method: 'POST',
      body: JSON.stringify({
        text: `New submission: ${response.schemaId} (${Object.keys(response.values).length} fields)`,
      }),
    })
  },
  onError(error) {
    console.error('Slack notification failed:', error)
  },
}
```

## Schema adapter

For storing and loading schemas from a database:

```ts
import { createHttpSchemaAdapter } from '@squaredr/fieldcraft'

const schemaAdapter = createHttpSchemaAdapter({
  baseUrl: 'https://api.example.com/schemas',
  headers: { 'Authorization': 'Bearer token' },
  timeout: 30000,
  cacheTtl: 60000,        // Cache schemas for 60 seconds
})

// CRUD operations
await schemaAdapter.save(schema)
const loaded = await schemaAdapter.load('contact-form')
await schemaAdapter.delete('old-form')
const { items, total } = await schemaAdapter.list({ page: 1, pageSize: 20, search: 'intake' })
```

Supabase also has a schema adapter:

```ts
import { createSupabaseSchemaAdapter } from '@squaredr/fieldcraft/adapters/supabase'

const schemaAdapter = createSupabaseSchemaAdapter({
  client: supabase,
  table: 'form_schemas',
})
```

## Field-level encryption

Both Supabase and Postgres adapters support encrypting specific fields before storage:

```ts
const adapter = createSupabaseAdapter({
  client: supabase,
  table: 'submissions',
  encryptFields: ['ssn', 'date_of_birth', 'medical_id'],
  encryptionKey: process.env.ENCRYPTION_KEY!,
})
```

Encryption utilities are also exported for manual use:

```ts
import { encrypt, decrypt } from '@squaredr/fieldcraft/adapters/postgres'

const encrypted = encrypt('sensitive-value', key)
const decrypted = decrypt(encrypted, key)
```

## Next steps

- [Drafts & prefill](/docs/submission/drafts-and-prefill) — save and restore form progress
- [Server validation](/docs/submission/server-validation) — validate schemas server-side

## Related reading

- [FieldCraft Storage Adapters Are Now Open Source](/blog/fieldcraft-adapters-now-open-source) — why adapters are MIT licensed
- [Self-Hosted Forms vs Cloud Forms](/blog/self-hosted-vs-cloud-forms) — the case for owning your form data
