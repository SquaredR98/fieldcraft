---
title: Telemetry
description: FieldCraft collects anonymous usage data on development and server runtimes to help prioritise work. It never runs in a respondent's browser, and it is one line to turn off.
---

## Overview

FieldCraft collects anonymous usage data so the maintainers can see which
field types are actually used, how complex real schemas get, and which
versions are live. That decides what gets built and what gets dropped.

**It is on by default, and it never runs in a browser.**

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

When telemetry is enabled, the following data is sent once per `createEngine()` call (rate-limited to one event per schema ID per 24 hours):

| Data | Example | Purpose |
|------|---------|---------|
| Schema ID (hashed) | `fc_a7x9k2` | Deduplicate events — the original ID is never sent |
| Field count | `12` | Understand form complexity |
| Section count | `3` | Understand form structure |
| Field type distribution | `{ short_text: 5, email: 2, custom: 1 }`: built-in types by name; from 1.14.0 your own types are counted together as `custom`, never named | Prioritize field type development |
| Feature flags | `usesConditions: true` | Know which features are adopted |
| Core version | `1.4.1` | Track version adoption |
| Node version | `20.11.0` | Ensure compatibility |
| Runtime | `browser` | Understand deployment environments |
| Schema valid | `true` | Track schema validation success rates |
| Timestamp | `2026-08-05T10:30:00Z` | Understand usage patterns over time |

### Feature flags collected

| Flag | What it means |
|------|---------------|
| `usesConditions` | At least one field or section has a `showIf` condition |
| `usesComputed` | At least one `calculated` field type is present |
| `usesDrafts` | `settings.enableDraftSaving` is `true` |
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

## How to enable

### Via environment variable

```bash
FIELDCRAFT_TELEMETRY_ENABLED=1
```

Set this in your `.env` file or CI/CD pipeline. The engine checks for the value `"true"` or `"1"`.

### Per-engine override

```typescript
const engine = createEngine(schema, {
  telemetry: true, // Enable for this engine instance
});
```

The `telemetry` option in `EngineOptions` takes precedence over the environment variable. This lets you enable or disable telemetry per form without changing global settings.

```typescript
// Disable even if env var is set
const engine = createEngine(schema, {
  telemetry: false,
});
```

## How to disable

Either of these turns it off completely:

```bash
FIELDCRAFT_TELEMETRY_ENABLED=false
```

```typescript
const engine = createEngine(schema, { telemetry: false });
```

The environment variable is the one to use in CI or a Dockerfile. The option
is per form, and takes precedence over the variable in both directions — so
`telemetry: true` also works if you deliberately want events from a runtime
that is off by default, including a browser.

No telemetry is sent while any of these hold:

- the runtime is a browser, unless you explicitly opted in
- `FIELDCRAFT_TELEMETRY_ENABLED` is `false` or `0`
- `telemetry: false` is passed to `createEngine()`

## Debug mode

To see what data would be sent without actually sending it, set the debug environment variable:

```bash
FIELDCRAFT_TELEMETRY_DEBUG=1
```

This prints the telemetry event to the console as JSON instead of sending it to the server. Useful for verifying what data is collected.

## Technical details

- Events are sent via a single `POST` request to `https://fieldcraft.squaredr.tech/api/telemetry`
- The request is fire-and-forget — it never blocks your application
- If the request fails, it fails silently — telemetry never throws errors
- Rate limited to one event per schema ID per 24 hours (prevents spam from hot-reloading)
- The relay endpoint forwards data to a Google Sheets webhook for analysis
- The source code for the telemetry module is fully open: [`packages/core/src/engine/telemetry.ts`](https://github.com/SquaredR98/fieldcraft/blob/main/packages/core/src/engine/telemetry.ts)

## Why telemetry

As an open-source project, FieldCraft has limited visibility into how the library is used in production. npm download counts don't tell us which field types people use, whether conditional logic is adopted, or what runtimes are popular. This data helps us:

- Prioritize development of the most-used field types
- Detect common schema validation failures
- Ensure compatibility with popular runtimes and Node.js versions
- Understand which features (conditions, computed fields, drafts) are worth investing in
