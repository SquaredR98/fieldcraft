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

## Where adapters run

**The Supabase, Postgres and webhook adapters run on your server only**, and so does the HTTP adapter whenever it carries a token. Never pass them, or their keys, to a `<Form>` in the browser: everything in browser code ships to every visitor, so a webhook secret there lets anyone sign fake submissions, and an encryption key or a database token there gives your data away.

In the browser, send the response to your own endpoint with `onSubmit`. That endpoint runs the adapters:

```tsx
'use client'
import { Form } from '@squaredr/fieldcraft/react'

export function ContactForm() {
  return (
    <Form
      schema={schema}
      onSubmit={async (response) => {
        const res = await fetch('/api/contact', { method: 'POST', body: JSON.stringify(response) })
        if (!res.ok) throw new Error('Could not send')
      }}
    />
  )
}
```

```ts
// app/api/contact/route.ts: on the server, where the secrets live
import { createPostgresAdapter } from '@squaredr/fieldcraft/adapters/postgres'
import { createWebhookAdapter } from '@squaredr/fieldcraft/adapters/webhook'

const adapters = [
  createPostgresAdapter({ connectionString: process.env.DATABASE_URL!, encryptionKey: process.env.ENCRYPTION_KEY! }),
  createWebhookAdapter({ url: process.env.WEBHOOK_URL!, secret: process.env.WEBHOOK_SECRET! }),
]

export async function POST(request: Request) {
  const response = await request.json()
  // Check the answers against the schema here too: the browser can be bypassed.
  await Promise.all(adapters.map((adapter) => adapter.submit(response)))
  return new Response(null, { status: 204 })
}
```

See [Server validation](/docs/submission/server-validation) for checking a submission before you store it.

## Submit adapters

### HTTP adapter

Built into `@squaredr/fieldcraft`. With a token in its headers it belongs on your server (see [Where adapters run](#where-adapters-run)); in the browser, point it at your own endpoint with no secret.

```ts
import { createHttpAdapter } from '@squaredr/fieldcraft'

// On your server: the token never reaches the browser.
const adapter = createHttpAdapter({
  url: 'https://api.example.com/submissions',
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${process.env.SUBMISSIONS_TOKEN}`,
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

Run it on your server with a server-side Supabase client. A service-role key bypasses row-level security, so it must never reach the browser.

```ts
import { createSupabaseAdapter } from '@squaredr/fieldcraft/adapters/supabase'
import { supabase } from './supabase-server' // a server-side client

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
  table: 'submissions',                     // a fixed name, never one built from a request
  encryptionKey: process.env.ENCRYPTION_KEY!, // encrypts the whole data column
  ssl: true,
})
```

The Postgres adapter encrypts the whole `data` column when `encryptionKey` is set (it does not read `encryptFields`), and stores plain text when the key is missing: check the key exists when your server starts.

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
const header = Buffer.from(String(req.headers['x-fieldcraft-signature'] ?? '')) // "sha256=<hex>"
const expected = Buffer.from(`sha256=${signPayload(rawBody, process.env.WEBHOOK_SECRET!)}`)
const valid = header.length === expected.length && timingSafeEqual(header, expected)
```

The signature covers the body only, so a captured request can be sent again: store each submission's `sessionToken` and ignore one you have already handled. The adapter retries failed deliveries, which makes the same check stop duplicates.

Each request also carries `x-fieldcraft-event` (`submit`) and `x-fieldcraft-timestamp` (ISO 8601). `createWebhookAdapter(...).submit()` resolves with nothing and throws on failure; `engine.submit()` gives the result for every adapter.

## Multiple adapters

An engine runs several adapters in parallel. On your server:

```ts
import { createEngine } from '@squaredr/fieldcraft'

const engine = createEngine(schema, { adapters: [postgresAdapter, webhookAdapter] })
```

In the browser, `<Form adapters>` takes only adapters that hold no secret, such as an HTTP adapter pointed at your own endpoint (see [Where adapters run](#where-adapters-run)).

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

// On your server: the token never reaches the browser.
const schemaAdapter = createHttpSchemaAdapter({
  baseUrl: 'https://api.example.com/schemas',
  headers: { 'Authorization': `Bearer ${process.env.SCHEMAS_TOKEN}` },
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

The Supabase adapter encrypts the fields you list before storage (the Postgres adapter encrypts its whole `data` column instead, as above). Both run on your server, with the key in a server environment variable. Without a key they store plain text, so check it exists when your server starts:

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
