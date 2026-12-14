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

**Requests do not follow redirects**, here and in the webhook and schema adapters: a redirect would carry their headers to another address. Give the final URL. A redirect fails at once with a message saying so; the usual causes are `http://` for an `https://` site and a missing or extra trailing slash.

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
  retries: 3,           // Retries network errors, timeouts, 5xx, 408, 429 (default)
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
  encryptionKey: process.env.ENCRYPTION_KEY!, // alone: encrypts all the answers
  ssl: true,
})
```

Encryption works the same in the Postgres and Supabase adapters: see [Encryption](#encryption).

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
  onRetry: (attempt, delayMs) => {
    console.log(`Webhook retry ${attempt} in ${delayMs} ms`)
  },
})
```

The webhook adapter signs each request with HMAC-SHA256, over its timestamp and its body. Check both on your endpoint with `verifyWebhook`:

```ts
import { verifyWebhook } from '@squaredr/fieldcraft/adapters/webhook'

// app/api/webhook/route.ts: read the raw body. Re-serialised JSON can
// change the bytes, and then the signature no longer matches.
export async function POST(request: Request) {
  const body = await request.text()
  const check = verifyWebhook({ body, headers: request.headers, secret: process.env.WEBHOOK_SECRET! })
  if (!check.valid) return new Response(check.reason, { status: 401 })

  // Store each idempotency key once: a repeat is a retry or a replay.
  if (await alreadyHandled(check.idempotencyKey)) return new Response(null, { status: 200 })
  await saveResponse(JSON.parse(body))
  return new Response(null, { status: 200 })
}
```

`verifyWebhook` compares signatures in constant time and refuses a request more than 5 minutes old (`toleranceSeconds` changes it), so a captured request cannot be sent later. Within those minutes, the idempotency key stops it: see [Sent again, stored once](#sent-again-stored-once). `reason` is `missing-signature`, `missing-timestamp`, `bad-signature` or `stale`.

Each request also carries `x-fieldcraft-event` (`submit`) and `x-fieldcraft-timestamp` (ISO 8601). The adapter throws when created if `secret` is empty, as it is when its environment variable is not set. `createWebhookAdapter(...).submit()` resolves with nothing and throws on failure; `engine.submit()` gives the result for every adapter.

## Sent again, stored once

A submission can arrive twice: an adapter retries after a timeout that had in fact succeeded, or the respondent presses Submit again after an error. Each submission therefore carries an id, `response.responseId`, which stays the same across those repeats (if the respondent changes an answer first, it is a new submission with a new id).

- **The HTTP and webhook adapters** send it as the `Idempotency-Key` header on every attempt. Your endpoint stores it with the response and ignores a key it has already stored.
- **The Postgres adapter** uses it as the row's `id` and ignores a duplicate.
- **The Supabase adapter** writes it to a `response_id` column and ignores a duplicate. The column must exist and be unique:

```sql
alter table formengine_responses add column response_id text unique;
```

The HTTP and webhook adapters retry what can succeed later: no answer (a network error or timeout), a server error, 408 and 429. Any other 4xx means the request was refused, so it fails at once.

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

## Encryption

The Postgres and Supabase adapters encrypt answers with AES-256-GCM before they are stored, under a 32-byte key, base64-encoded, kept in a server environment variable (`openssl rand -base64 32` makes one).

- **`encryptFields` and `encryptionKey`**: those fields are encrypted one by one; the others stay readable, so you can still search and filter on them.
- **`encryptionKey` alone**: all the answers are encrypted, as one value.
- **Neither**: the answers are stored as they are.

```ts
const adapter = createSupabaseAdapter({
  client: supabase,
  table: 'submissions',
  encryptFields: ['ssn', 'date_of_birth', 'medical_id'],
  encryptionKey: process.env.ENCRYPTION_KEY!,
})
```

**The adapter will not store plain text by mistake.** It throws when it is created if `encryptFields` is set without a key, if `encryptionKey` is passed but empty (the environment variable is not set), or if the key is not 32 bytes. Your server fails at start-up rather than on someone's submission.

To read the answers back, both adapter subpaths export the same functions:

```ts
import { decrypt, decryptFields } from '@squaredr/fieldcraft/adapters/postgres'

// encryptionKey alone: one encrypted value
const answers = JSON.parse(decrypt(row.data, key))

// encryptFields: the listed fields
const answers = decryptFields(JSON.parse(row.data), ['ssn', 'date_of_birth'], key)
```

From Supabase, `row.data` arrives already parsed: pass it to `decryptFields` as it is. `encrypt` and `encryptFields` do the reverse. A value that was altered, or read with the wrong key, throws.

## Next steps

- [Drafts & prefill](/docs/submission/drafts-and-prefill) — save and restore form progress
- [Server validation](/docs/submission/server-validation) — validate schemas server-side

## Related reading

- [FieldCraft Storage Adapters Are Now Open Source](/blog/fieldcraft-adapters-now-open-source) — why adapters are MIT licensed
- [Self-Hosted Forms vs Cloud Forms](/blog/self-hosted-vs-cloud-forms) — the case for owning your form data
