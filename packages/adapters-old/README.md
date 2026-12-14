# @squaredr/fieldcraft-adapters

Storage and delivery adapters for [FieldCraft](https://fieldcraft.squaredr.tech). Postgres, Supabase, and Webhook in a single package with subpath imports.

[![npm version](https://img.shields.io/npm/v/@squaredr/fieldcraft-adapters)](https://www.npmjs.com/package/@squaredr/fieldcraft-adapters)
[![MIT License](https://img.shields.io/badge/license-MIT-blue.svg)](../../LICENSE)

> **Website:** [fieldcraft.squaredr.tech](https://fieldcraft.squaredr.tech) · **Docs:** [fieldcraft.squaredr.tech/docs/submission/adapters-overview](https://fieldcraft.squaredr.tech/docs/submission/adapters-overview) · **GitHub:** [github.com/SquaredR98/fieldcraft](https://github.com/SquaredR98/fieldcraft)

## Moving to 2.0

> **1.x is maintained until 31 December 2027:** security fixes and fixes for serious bugs (forms that break, answers that are lost), and no new features. For the new layouts, the review step, addresses by country and the rest, move to 2.0: [what's new in 2.0](https://fieldcraft.squaredr.tech/blog/fieldcraft-2-0).

In 2.0 the adapters are part of the single package:

```bash
npm uninstall @squaredr/fieldcraft-adapters
npm install @squaredr/fieldcraft
```

Import the adapter you use from its own subpath: `@squaredr/fieldcraft/adapters/postgres`, `/adapters/supabase` or `/adapters/webhook`. The Postgres and Supabase draft tables need two new columns, and webhook headers are now `X-FieldCraft-*`: the guide lists every change, [Migrating from 1.x](https://fieldcraft.squaredr.tech/docs/migrating-from-1x).

## Install

```bash
npm install @squaredr/fieldcraft-adapters
```

Install only the peer dependencies you need:

```bash
# For Postgres
npm install drizzle-orm postgres @paralleldrive/cuid2

# For Supabase
npm install @supabase/supabase-js

# For Webhook — no additional deps needed
```

## Usage

```typescript
// Postgres
import { createPostgresAdapter } from '@squaredr/fieldcraft-adapters/postgres'

const postgres = createPostgresAdapter({
  connectionString: process.env.DATABASE_URL,
})

// Supabase
import { createSupabaseAdapter } from '@squaredr/fieldcraft-adapters/supabase'
import { createClient } from '@supabase/supabase-js'

const supabase = createSupabaseAdapter({
  // On your server. With the anon key, row-level security must allow inserts;
  // a service-role key bypasses it and must never reach the browser.
  client: createClient(process.env.SUPABASE_URL, process.env.SUPABASE_ANON_KEY),
})

// Webhook
import { createWebhookAdapter } from '@squaredr/fieldcraft-adapters/webhook'

const webhook = createWebhookAdapter({
  url: 'https://api.example.com/submissions',
  secret: process.env.WEBHOOK_SECRET,
})
```

**Adapters run on your server only.** They hold secrets (a database URL, a
webhook secret, an encryption key), and anything in browser code ships to every
visitor. In the browser, send the response to your own endpoint; that endpoint
calls the adapter:

```tsx
// In the browser
<FormEngineRenderer
  schema={schema}
  onSubmit={(response) => fetch('/api/submit', { method: 'POST', body: JSON.stringify(response) })}
/>
```

```ts
// On your server (for example app/api/submit/route.ts)
export async function POST(request: Request) {
  await adapter.submit(await request.json())
  return new Response(null, { status: 204 })
}
```

## Postgres Adapter

| Option | Type | Required | Description |
|---|---|---|---|
| `connectionString` | `string` | Yes | PostgreSQL connection URL |
| `ssl` | `boolean` | No | Enable SSL (defaults to `true` in production) |
| `encryptionKey` | `string` | No | 32-byte key, base64-encoded, for AES-256-GCM encryption |
| `onSuccess` | `(response) => void` | No | Callback after successful insert |
| `onError` | `(error) => void` | No | Callback on insert failure |

**Encryption:** Pass `encryptionKey` to encrypt the entire response payload with AES-256-GCM (`encryptFields` is not read here). From 1.1.1 an adapter refuses, when it is created, settings that would store plain text: `encryptFields` without a key, an `encryptionKey` passed but empty (an unset environment variable), or a key that is not 32 bytes.

**Drafts:** Use `createPostgresDraftAdapter` for save/resume of in-progress forms.

## Supabase Adapter

| Option | Type | Required | Description |
|---|---|---|---|
| `client` | `SupabaseClient` | Yes | Supabase client instance |
| `table` | `string` | No | Table name (default: `formengine_responses`) |
| `encryptionKey` | `string` | No | 32-byte key, base64-encoded, for AES-256-GCM |
| `encryptFields` | `string[]` | No | Field names to encrypt individually |
| `onSuccess` | `(response, values) => void` | No | Callback after successful insert |
| `onError` | `(error) => void` | No | Callback on insert failure |

**Field-level encryption:** Encrypt specific fields while leaving others searchable. Needs both `encryptFields` and `encryptionKey`. From 1.1.1 an adapter refuses, when it is created, settings that would store plain text: `encryptFields` without a key, an `encryptionKey` passed but empty (an unset environment variable), or a key that is not 32 bytes.

**Schema CRUD:** Use `createSupabaseSchemaAdapter` to load/save/list/delete form schemas from Supabase.

**Drafts:** Use `createSupabaseDraftAdapter` for save/resume of in-progress forms.

## Webhook Adapter

| Option | Type | Required | Description |
|---|---|---|---|
| `url` | `string` | Yes | Webhook endpoint URL |
| `secret` | `string` | Yes | HMAC-SHA256 signing secret |
| `retries` | `number` | No | Max retry attempts (default: 3) |
| `retryDelayMs` | `number` | No | Base delay in ms (default: 1000) |
| `retryBackoff` | `'linear' \| 'exponential'` | No | Backoff strategy (default: `'exponential'`) |
| `timeoutMs` | `number` | No | Request timeout in ms (default: 30000) |
| `headers` | `Record<string, string>` | No | Custom HTTP headers |
| `transform` | `(response) => any` | No | Payload transform function |
| `onSuccess` | `(response, status) => void` | No | Callback after successful delivery |
| `onError` | `(error, attempt) => void` | No | Callback on delivery failure |
| `onRetry` | `(attempt, delay) => void` | No | Callback before each retry |

**HMAC signing:** Every request includes an `X-FormEngine-Signature` header (`sha256=<hex>` of the raw body). Use `signPayload` to verify on your server, comparing in constant time. **1.x signs the body only, not the time it was sent**, so a captured request stays valid and can be sent again later. Store each submission's `sessionToken` and `submittedAt` (from the body) and ignore one you have already handled. FieldCraft 2.0 signs the timestamp too and adds `verifyWebhook`, which refuses an old request.

**Retries:** Configurable exponential backoff with jitter.

## Migration from old packages

This package replaces the individual adapter packages:

```diff
- import { createPostgresAdapter } from '@squaredr/fieldcraft-postgres'
+ import { createPostgresAdapter } from '@squaredr/fieldcraft-adapters/postgres'

- import { createSupabaseAdapter } from '@squaredr/fieldcraft-supabase'
+ import { createSupabaseAdapter } from '@squaredr/fieldcraft-adapters/supabase'

- import { createWebhookAdapter } from '@squaredr/fieldcraft-webhook'
+ import { createWebhookAdapter } from '@squaredr/fieldcraft-adapters/webhook'
```

## Community

- [Docs](https://fieldcraft.squaredr.tech/docs/submission/adapters-overview) — Adapter documentation
- [GitHub](https://github.com/SquaredR98/fieldcraft) — Source code and issues

## License

MIT
