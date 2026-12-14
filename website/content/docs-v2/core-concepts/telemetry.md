---
title: Telemetry
description: FieldCraft collects anonymous usage data on development and server runtimes to help prioritise work. It never runs in a respondent's browser, and it is one line to turn off.
---

## Overview

FieldCraft collects anonymous usage data so the maintainers can see which
field types are actually used, how complex real schemas get, and which
versions are live. That decides what gets built and what gets dropped.

**It is on by default on Node and edge runtimes, and off in a browser unless you opt in.**

That second part is the important one. `createEngine()` runs on every render,
so browser telemetry would mean an event per visitor per page load — traffic
from the people filling in your forms, not from you. FieldCraft does not do
that. Events are sent only from Node and edge runtimes: your builds, your
server-side renders, your tests. Machines belonging to the developer who
installed it.

The first time an event is sent, the library prints a one-off console notice
saying what it collects and how to stop it. On by default is only reasonable
if it announces itself.

## What is collected

When telemetry is enabled, the following data is sent when an engine is created, at most once per schema ID per 24 hours in one process:

| Data | Example | Purpose |
|------|---------|---------|
| Schema ID (hashed) | `fc_a7x9k2` | Deduplicate events — the original ID is never sent |
| Field count | `12` | Understand form complexity |
| Section count | `3` | Understand form structure |
| Field type distribution | `{ short_text: 5, email: 2, custom: 1 }`: built-in types by name; your own types counted together as `custom`, never named | Prioritize field type development |
| Feature flags | `usesConditions: true` | Know which features are adopted |
| Package version | the installed version | Track version adoption |
| Node version | `20.11.0` | Ensure compatibility |
| Runtime | `node` or `edge` | Understand deployment environments |
| Schema valid | `true` | Track schema validation success rates |
| Timestamp | `2026-08-05T10:30:00Z` | Understand usage patterns over time |

### Feature flags collected

| Flag | What it means |
|------|---------------|
| `usesConditions` | At least one field or section has a `showIf` condition |
| `usesComputed` | At least one `calculated` field type is present |
| `usesDrafts` | Drafts were deliberately set up: `settings.allowDraftSave` is `true`, auto-save is on, or a draft adapter is passed |
| `usesScoring` | At least one `scoring` field or field with a `score` property |
| `usesAdapters` | Submission adapters are configured in engine options |
| `usesPrefill` | Prefill config or prefill values are present |

## What is NOT collected

- No field values or user responses
- No schema content (titles, labels, descriptions, option text)
- No personally identifiable information (PII)
- No file paths, environment variables, or API keys
- No IP addresses (the relay endpoint does not log IPs)
- No cookies or browser fingerprints

## Defaults

| Runtime | Default |
|---------|---------|
| Node | On |
| Edge (Cloudflare Workers, Vercel Edge, Deno Deploy) | On |
| Browser | Off |

You do not need to enable anything. To force it on where it is off (a
browser, for example), pass `telemetry: true` to the engine or set
`FIELDCRAFT_TELEMETRY_ENABLED=true`.

The order of precedence is the engine option, then the environment variable,
then the runtime default.

## How to turn it off

Any one of these turns it off:

```bash
FIELDCRAFT_TELEMETRY_ENABLED=false
```

```ts
import { createEngine } from '@squaredr/fieldcraft'

const engine = createEngine(schema, { telemetry: false })
```

```tsx
import { Form } from '@squaredr/fieldcraft/react'

<Form schema={schema} onSubmit={save} telemetry={false} />
```

The environment variable is the one to use in CI or a Dockerfile. The option
is per form and wins over the variable in both directions. `0` works as well
as `false` for the variable.

No event is sent while any of these hold:

- the runtime is a browser and you have not opted in
- `FIELDCRAFT_TELEMETRY_ENABLED` is `false` or `0`
- `telemetry: false` is passed to the engine or to `<Form>`

## The one-time notice

Before the first event in a process, FieldCraft prints one console message.
It says what is collected, how to opt out, and links to this page. It prints
once per process, not once per engine, and never in a browser.

## Debug mode

To see what data would be sent without actually sending it, set the debug environment variable:

```bash
FIELDCRAFT_TELEMETRY_DEBUG=1
```

This prints the event to the console as JSON instead of sending it. Use it to see exactly what is collected.

## Technical details

- Events are sent with a single `POST` to `https://fieldcraft.squaredr.tech/api/telemetry`
- The request is fire-and-forget. It never blocks your application
- If the request fails, it fails silently. Telemetry never throws
- Rate limiting is in memory, so a restart sends again
- The request carries a timestamp and a signature. The signing key is public, so this keeps scanners out and is not a security feature
- The module is open source: [`telemetry.ts`](https://github.com/SquaredR98/fieldcraft/blob/main/packages/fieldcraft/src/engine/telemetry.ts)

## Why telemetry

As an open-source project, FieldCraft has limited visibility into how the library is used in production. npm download counts don't tell us which field types people use, whether conditional logic is adopted, or what runtimes are popular. This data helps us:

- Prioritize development of the most-used field types
- Detect common schema validation failures
- Ensure compatibility with popular runtimes and Node.js versions
- Understand which features (conditions, computed fields, drafts) are worth investing in
