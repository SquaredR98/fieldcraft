# @squaredr/fieldcraft-supabase

Supabase storage adapter for [FieldCraft](https://fieldcraft.squaredr.tech). Stores form responses in Supabase with optional field-level AES-256-GCM encryption and row-level security support.

## Install

```bash
npm install @squaredr/fieldcraft-supabase @supabase/supabase-js
```

**Peer dependencies:** Requires `@squaredr/fieldcraft-core` v1.0.0+ and `@supabase/supabase-js` v2.0+.

## Quick Start

```typescript
import { createClient } from '@supabase/supabase-js'
import { createSupabaseAdapter } from '@squaredr/fieldcraft-adapters/supabase'

// On your server. With the anon key, row-level security must allow inserts;
// a service-role key bypasses it and must never reach the browser.
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_ANON_KEY,
)

const adapter = createSupabaseAdapter({
  client: supabase,
  table: 'formengine_responses', // default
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

## Field-Level Encryption

Encrypt specific fields while leaving others in plaintext (useful for searching non-sensitive columns):

```typescript
const adapter = createSupabaseAdapter({
  client: supabase,
  encryptionKey: process.env.ENCRYPTION_KEY, // 32 bytes, base64-encoded
  encryptFields: ['ssn', 'date_of_birth', 'medical_record'],
})
```

You can also use the encryption utilities directly:

```typescript
import { encryptFields, decryptFields } from '@squaredr/fieldcraft-supabase'

const encrypted = encryptFields(values, ['ssn', 'dob'], key)
const decrypted = decryptFields(encrypted, ['ssn', 'dob'], key)
```

## Draft Persistence

Save and resume in-progress forms:

```typescript
import { createSupabaseDraftAdapter } from '@squaredr/fieldcraft-supabase'

const draftAdapter = createSupabaseDraftAdapter({
  client: supabase,
})
```

## Configuration

| Option | Type | Required | Description |
|---|---|---|---|
| `client` | `SupabaseClient` | Yes | Supabase client instance |
| `table` | `string` | No | Table name (default: `formengine_responses`) |
| `encryptionKey` | `string` | No | 32-byte key, base64-encoded, for AES-256-GCM |
| `encryptFields` | `string[]` | No | Field names to encrypt |
| `onSuccess` | `(response, values) => void` | No | Callback after successful insert |
| `onError` | `(error) => void` | No | Callback on insert failure |

## Row-Level Security

The adapter is compatible with Supabase RLS policies. Configure your table's RLS rules to control which users can read/write responses.

## Community

- [Docs](https://fieldcraft.squaredr.tech/docs/submission/adapters-overview) — Adapter documentation
- [GitHub](https://github.com/SquaredR98/fieldcraft) — Source code and issues

## License

MIT
