# @squaredr/fieldcraft-postgres

PostgreSQL storage adapter for [FieldCraft](https://fieldcraft.squaredr.tech). Stores form responses directly in PostgreSQL using Drizzle ORM with optional AES-256-GCM encryption.

## Install

```bash
npm install @squaredr/fieldcraft-postgres
```

**Peer dependency:** Requires `@squaredr/fieldcraft-core` v1.0.0+.

## Quick Start

```typescript
import { createPostgresAdapter } from '@squaredr/fieldcraft-postgres'

const adapter = createPostgresAdapter({
  connectionString: process.env.DATABASE_URL,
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

## Encryption

Enable AES-256-GCM encryption on the entire response payload:

```typescript
const adapter = createPostgresAdapter({
  connectionString: process.env.DATABASE_URL,
  encryptionKey: process.env.ENCRYPTION_KEY, // 32 bytes, base64-encoded
})
```

You can also use the encryption utilities directly:

```typescript
import { encrypt, decrypt } from '@squaredr/fieldcraft-postgres'

const encrypted = encrypt(plaintext, key)
const decrypted = decrypt(encrypted, key)
```

## Draft Persistence

Save and resume in-progress forms:

```typescript
import { createPostgresDraftAdapter } from '@squaredr/fieldcraft-postgres'

const draftAdapter = createPostgresDraftAdapter({
  connectionString: process.env.DATABASE_URL,
})
```

## Configuration

| Option | Type | Required | Description |
|---|---|---|---|
| `connectionString` | `string` | Yes | PostgreSQL connection URL |
| `ssl` | `boolean` | No | Enable SSL (defaults to `true` in production) |
| `encryptionKey` | `string` | No | 32-byte key, base64-encoded, for AES-256-GCM encryption |
| `onSuccess` | `(response) => void` | No | Callback after successful insert |
| `onError` | `(error) => void` | No | Callback on insert failure |

## Database Schema

The adapter uses Drizzle ORM and expects a `formengine_responses` table. A Drizzle schema definition is included — run migrations with your preferred Drizzle setup.

## Community

- [Docs](https://fieldcraft.squaredr.tech/docs/submission/adapters-overview) — Adapter documentation
- [GitHub](https://github.com/SquaredR98/fieldcraft) — Source code and issues

## License

MIT
