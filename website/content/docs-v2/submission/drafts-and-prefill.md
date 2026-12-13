---
title: Drafts & prefill
description: Persist answers across page refreshes, resume saved drafts, and pre-populate fields from URLs, props, or external data.
---

## Draft persistence

In a browser, drafts work with no setup. As the respondent answers, the draft
is saved a second after the last change; when they come back (a reload, a
closed tab, a link opened later), the form offers **Resume** or **Start over**.

- **One session per form.** The engine keeps a session id for each form in
  the browser (`fc_session__{schemaId}` in `localStorage`), so the next visit
  finds the draft. A successful submit forgets it, and the visit after that
  starts fresh.
- **A found draft is kept** exactly as it was until the respondent resumes it
  or starts over: nothing they do in the meantime overwrites it.
- **Your own session.** Pass `sessionToken` (for example, the signed-in
  user's id) and it is used as is, on every device that passes it.

The schema settings tune it:

```ts
settings: {
  allowDraftSave: false,        // turn drafts off for this form
  draftStorage: 'local',        // 'local' (default) | 'server' | 'both'
  draftTtlHours: 72,            // how long a draft lasts (default 72)
}
```

Save on a timer instead of after each change with `autoSaveIntervalMs`
(engine option, or a `<Form>` prop), or save when you choose with
`engine.saveDraft()`.

### Resume or not

```tsx
<FormRenderer engine={engine} />                     // asks: Resume / Start over
<FormRenderer engine={engine} resumeDraft="auto" />  // resumes without asking
```

The prompt's text is in `messages` (`draft.*`). To build your own, read
`state.hasDraft` and call `engine.loadDraft()` or `engine.clearDraft()`.

### What's saved in a draft

```ts
type DraftData = {
  schemaId: string
  sessionToken: string
  partialData: Record<string, unknown>    // the answers
  currentSectionId?: string               // the step they were on
  visitedSectionIds?: string[]
  footprint?: string[]                    // their path through the form, so a
  footprintIndex?: number                 // resumed form continues on the same branch
  savedAt: string                         // ISO timestamp
  expiresAt: string                       // savedAt + draftTtlHours
  schemaVersion?: string
}
```

### Engine methods

```ts
await engine.saveDraft()                  // save now
const resumed = await engine.loadDraft()  // restore; true if a draft was found
engine.clearDraft()                       // delete it (Start over)
```

### Server-side drafts

For drafts that follow a respondent across devices, store them on a server
with a `DraftAdapter`, set `draftStorage: 'server'` (or `'both'`, to keep a
local copy too) in the schema settings, and pass the same `sessionToken` on
every device (the signed-in user's id, say). Without `draftStorage` the
adapter is never called:

```ts
import { createSupabaseDraftAdapter } from '@squaredr/fieldcraft/adapters/supabase'

const draftAdapter = createSupabaseDraftAdapter({
  client: supabase,
  table: 'form_drafts',          // default: 'formengine_drafts'
  ttlHours: 168,                 // 1 week
})
```

Pass it to the renderer:

```tsx
<Form
  schema={schema}                // settings: { draftStorage: 'server' }
  sessionToken={user.id}
  draftAdapter={draftAdapter}
  onSubmit={handleSubmit}
/>
```

Or use the Postgres adapter:

```ts
import { createPostgresDraftAdapter } from '@squaredr/fieldcraft/adapters/postgres'

const draftAdapter = createPostgresDraftAdapter({
  connectionString: process.env.DATABASE_URL!,
  table: 'form_drafts',
  ttlHours: 168,
  ssl: true,
})
```

Both adapters store the respondent's path through the form (`footprint` and `footprintIndex`), so a resumed draft continues on the same branch, at the same step. They need two columns in the drafts table; drafts saved before them still load, starting from their section:

```sql
alter table formengine_drafts
  add column footprint json,
  add column footprint_index integer;
```

With Drizzle, the tables are exported for your migrations: `drafts` and `responses`, or `draftsTable(name)` and `responsesTable(name)` when you set `table`.

### Building a custom draft adapter

Implement the `DraftAdapter` interface:

```ts
import type { DraftAdapter, DraftData } from '@squaredr/fieldcraft'

const redisDraftAdapter: DraftAdapter = {
  async save(draft: DraftData) {
    const key = `draft:${draft.schemaId}:${draft.sessionToken}`
    await redis.set(key, JSON.stringify(draft), 'EX', draft.expiresAt)
  },
  async load(schemaId: string, sessionToken: string) {
    const key = `draft:${schemaId}:${sessionToken}`
    const data = await redis.get(key)
    return data ? JSON.parse(data) : null
  },
  async delete(schemaId: string, sessionToken: string) {
    const key = `draft:${schemaId}:${sessionToken}`
    await redis.del(key)
  },
}
```

## Prefill

Pre-populate field values from external data. Three sources are supported.

### Props prefill

Pass values directly:

```tsx
<Form
  schema={schema}
  prefill={{
    email: 'user@example.com',
    company: 'Acme Inc',
    plan: 'enterprise',
  }}
  onSubmit={handleSubmit}
/>
```

### URL prefill

Configure URL-based prefill in the schema:

```ts
settings: {
  prefill: {
    source: 'url',              // 'props' | 'url' | 'both'
    paramPrefix: 'fc_',         // URL params prefixed with fc_
  },
}
```

Then link to the form with query parameters:

```
https://example.com/form?fc_email=user@example.com&fc_plan=enterprise
```

The `paramPrefix` prevents collisions with other query parameters.

### Combined prefill

With `source: 'both'`, props values take priority over URL values for the same field.

### Transform

Apply transformations to prefilled values:

```ts
settings: {
  prefill: {
    source: 'both',
    transform: {
      email: (value) => String(value).toLowerCase(),
      phone: (value) => String(value).replace(/\D/g, ''),
    },
  },
}
```

### prefillKey

Map external data keys to field IDs:

```ts
{
  id: 'user_email',
  type: 'email',
  label: 'Email',
  prefillKey: 'email',         // Maps external key 'email' → field 'user_email'
}
```

This lets your URL parameters or API data use different key names than your field IDs.

## Next steps

- [Adapters overview](/docs/submission/adapters-overview) — submission targets and encryption
- [Server validation](/docs/submission/server-validation) — validate schemas before rendering

## Related reading

- [6 Hard-Won UX Lessons](/blog/form-ux-lessons) — why silent auto-save matters
- [The Real Cost of Building Forms From Scratch](/blog/real-cost-building-forms) — draft persistence as one of 8 core systems
