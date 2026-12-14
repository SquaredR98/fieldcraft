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

**1.x adapters follow redirects**, carrying their headers to the address a redirect points at. Browsers and Node drop `Authorization` when that address is another site, but not other headers (an `X-Api-Key`, say): use the endpoint's final URL, and keep secrets in `Authorization`. 2.0 does not follow redirects.

**The Supabase, Postgres and webhook adapters run on your server only**, and so does the HTTP adapter whenever it carries a token. Never pass them, or their keys, to `<FormEngineRenderer>` in the browser: everything in browser code ships to every visitor, so a webhook secret there lets anyone sign fake submissions, and an encryption key or a database token there gives your data away.

In the browser, send the response to your own endpoint with `onSubmit`; that endpoint runs the adapters:

```tsx
<FormEngineRenderer
  schema={schema}
  onSubmit={(response) => fetch('/api/submit', { method: 'POST', body: JSON.stringify(response) })}
/>
```

```ts
// On your server (for example app/api/submit/route.ts)
import { createWebhookAdapter } from '@squaredr/fieldcraft-adapters/webhook'

const webhook = createWebhookAdapter({ url: process.env.WEBHOOK_URL!, secret: process.env.WEBHOOK_SECRET! })

export async function POST(request: Request) {
  await webhook.submit(await request.json())
  return new Response(null, { status: 204 })
}
```

## Submit adapters

### HTTP adapter

Built into `@squaredr/fieldcraft-core`:

```ts
import { createHttpAdapter } from '@squaredr/fieldcraft-core'

const adapter = createHttpAdapter({
  url: 'https://api.example.com/submissions',
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${process.env.SUBMISSIONS_TOKEN}`, // on your server only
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

From `@squaredr/fieldcraft-adapters`:

```ts
import { createSupabaseAdapter } from '@squaredr/fieldcraft-adapters'
import { supabase } from './supabase'

const adapter = createSupabaseAdapter({
  client: supabase,
  table: 'form_submissions',              // Default: 'form_submissions'
  encryptFields: ['ssn', 'date_of_birth'], // Fields to encrypt at rest
  encryptionKey: process.env.ENCRYPTION_KEY!,
})
```

### Postgres adapter

```ts
import { createPostgresAdapter } from '@squaredr/fieldcraft-adapters'

const adapter = createPostgresAdapter({
  connectionString: process.env.DATABASE_URL!,
  table: 'submissions',
  encryptionKey: process.env.ENCRYPTION_KEY!, // encrypts all the answers
  ssl: true,
})
```

### Webhook adapter

```ts
import { createWebhookAdapter } from '@squaredr/fieldcraft-adapters'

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
import { signPayload } from '@squaredr/fieldcraft-adapters'

// On your webhook endpoint. Sign the raw body exactly as received:
// re-serialising parsed JSON can change the bytes.
const header = Buffer.from(String(req.headers['x-formengine-signature'] ?? '')) // "sha256=<hex>"
const expected = Buffer.from(`sha256=${signPayload(rawBody, process.env.WEBHOOK_SECRET!)}`)
const valid = header.length === expected.length && timingSafeEqual(header, expected)
```

**1.x signs the body only, not the time it was sent**, so a captured request stays valid and can be sent again later. Store each submission's `sessionToken` and `submittedAt` (from the body) and ignore one you have already handled. FieldCraft 2.0 signs the timestamp too and adds `verifyWebhook`, which refuses an old request.

## Multiple adapters

An engine runs several adapters in parallel. On your server:

```ts
import { createEngine } from '@squaredr/fieldcraft-core'

const engine = createEngine(schema, { adapters: [postgresAdapter, webhookAdapter] })
```

In the browser, `adapters` takes only adapters that hold no secret, such as an HTTP adapter pointed at your own endpoint (see [Where adapters run](#where-adapters-run)).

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
import type { SubmitAdapter, FormResponse } from '@squaredr/fieldcraft-core'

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
import { createHttpSchemaAdapter } from '@squaredr/fieldcraft-core'

const schemaAdapter = createHttpSchemaAdapter({
  baseUrl: 'https://api.example.com/schemas',
  headers: { 'Authorization': `Bearer ${process.env.SCHEMAS_TOKEN}` }, // on your server only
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
import { createSupabaseSchemaAdapter } from '@squaredr/fieldcraft-adapters'

const schemaAdapter = createSupabaseSchemaAdapter({
  client: supabase,
  table: 'form_schemas',
})
```

## Field-level encryption

The Supabase adapter encrypts the fields you list (`encryptFields`, with `encryptionKey`); the others stay readable. It needs both: a key without fields would encrypt nothing, so it is refused. The Postgres adapter encrypts all the answers as one value when given `encryptionKey`, and does not read `encryptFields`.

From 1.1.1 an adapter refuses, when it is created, settings that would store plain text: `encryptFields` without a key, an `encryptionKey` passed but empty (an unset environment variable), or a key that is not 32 bytes.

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
import { encrypt, decrypt } from '@squaredr/fieldcraft-adapters'

const encrypted = encrypt('sensitive-value', key)
const decrypted = decrypt(encrypted, key)
```

## Next steps

- [Drafts & prefill](/docs/submission/drafts-and-prefill) — save and restore form progress
- [Server validation](/docs/submission/server-validation) — validate schemas server-side

## Related reading

- [FieldCraft Storage Adapters Are Now Open Source](/blog/fieldcraft-adapters-now-open-source) — why adapters are MIT licensed
- [Self-Hosted Forms vs Cloud Forms](/blog/self-hosted-vs-cloud-forms) — the case for owning your form data
