# @squaredr/fieldcraft

Forms from a JSON schema: an engine that holds the logic (conditions,
validation, calculations, navigation, drafts) and an optional React renderer
that draws it. Responses go where you send them; FieldCraft has no server in
the middle.

> **Coming from 1.x?** This package replaces `@squaredr/fieldcraft-core`,
> `-react`, `-adapters` and `-templates`, which are maintained until 31 December 2027. [Migrating from 1.x](https://fieldcraft.squaredr.tech/docs/migrating-from-1x)
> lists every change.

| Import                                  | What it is                                                                       | Needs                                         |
| --------------------------------------- | -------------------------------------------------------------------------------- | --------------------------------------------- |
| `@squaredr/fieldcraft`                  | The engine, the schema validator and the flow-map compiler                       | `zod` (installed with it)                     |
| `@squaredr/fieldcraft/lean`             | The engine only, for running a compiled flow map in the browser                  | nothing                                       |
| `@squaredr/fieldcraft/react`            | Components, hooks, layouts and slots that draw an engine                         | `react`, `react-dom`, `radix-ui`, `dompurify` |
| `@squaredr/fieldcraft/react/fields`     | The field components and UI parts, for wrapping or extending a field             | as `/react`                                   |
| `@squaredr/fieldcraft/react/messages`   | `useMessages`, `defaultMessages`, `fieldMessages`: every word the renderer shows | as `/react`                                   |
| `@squaredr/fieldcraft/react/styles.css` | The renderer's stylesheet                                                        | —                                             |
| `@squaredr/fieldcraft/data`             | Reference lists: `COUNTRIES`, `TIMEZONES`, `ADDRESS_FORMATS`                     | nothing                                       |
| `@squaredr/fieldcraft/adapters/*`       | Where responses and drafts go: `/postgres`, `/supabase`, `/webhook`              | that adapter's database client                |
| `@squaredr/fieldcraft/templates`        | 16 ready-made form schemas                                                       | nothing                                       |

An app downloads only what it imports, and a form loads only the field types
and layout pieces it uses.

## Install

Engine only (servers, workers, your own UI):

```sh
npm i @squaredr/fieldcraft
```

With the React renderer:

```sh
npm i @squaredr/fieldcraft react react-dom radix-ui dompurify
```

The four React-side packages are optional peers. An engine-only install
never pulls them in, and the engine entries never import React, so they are
safe on a server. `/react` is marked `"use client"`.

## A schema

A form is sections of questions. This one is the example used throughout:

```json
{
  "id": "signup",
  "version": "1.0.0",
  "title": "Sign up",
  "submitAction": { "type": "callback" },
  "settings": { "displayMode": "stepped" },
  "sections": [
    {
      "id": "about",
      "title": "About you",
      "questions": [
        { "id": "name", "type": "short_text", "label": "Your name", "required": true },
        { "id": "email", "type": "email", "label": "Email", "required": true }
      ]
    },
    {
      "id": "team",
      "title": "Your team",
      "questions": [{ "id": "size", "type": "number", "label": "How many people?" }]
    }
  ]
}
```

The registry has 44 field types: 34 inputs, and 10 that only display
(`welcome-screen`, `info_block`, `divider`, `image` and so on). Display types
never take `required` or `validation`; the schema validator rejects them.

## React

### The one-liner

```tsx
import { Form } from "@squaredr/fieldcraft/react";
import "@squaredr/fieldcraft/react/styles.css";

export function Signup() {
  return <Form schema={schema} onSubmit={(response) => save(response)} />;
}
```

`<Form>` creates the engine and draws it. It takes the engine options
(`onSubmit`, `adapters`, `prefill`, `draftAdapter`, `validators`, …) and the
drawing options (`theme`, `components`, labels, `hideNavigation`, …) as props.
`<FormEngineRenderer>` is the same component under its 1.x name.

### Holding the engine

When you need the engine itself (to read state, drive navigation, or put the
step in the URL), create it with `useEngine` and draw it with
`<FormRenderer>`:

```tsx
import { FormRenderer, useEngine, useEngineState } from "@squaredr/fieldcraft/react";

export function Signup() {
  const engine = useEngine(schema, { onSubmit: save });
  const name = useEngineState(engine, (state) => state.values.name);

  return (
    <>
      {name ? <p>Hi, {String(name)}</p> : null}
      <FormRenderer engine={engine} />
    </>
  );
}
```

- **`useEngine(schema, options?)`** creates the engine once and returns it as
  is: every method, no wrapper. Later changes to its arguments are ignored; to
  start a different form, change the component's `key`.
- **`<FormRenderer engine>`** draws an engine it is given and never owns it.
  It also accepts an engine from `createEngine` or `createFlowEngine`.
- **`useEngineState(engine, select?, isEqual?)`** returns the engine's state.
  With a selector, the component re-renders only when the selected value
  changes (`Object.is`, or your `isEqual`).

### The step in the URL

```tsx
const engine = useEngine(schema);
useStepUrl(engine);
return <FormRenderer engine={engine} />;
```

`useStepUrl` keeps the current step in `?step=`: a section id in stepped mode,
a question id in conversational mode. Classic mode shows every section at
once and is not synced.

The URL is a request, not a command. A step named in the URL opens only if
`engine.goToStep(id)` allows it: the respondent has reached it, it is still
shown, and nothing between here and there has become invalid. If not, the URL
is put back. Each move pushes a history entry, so the browser's Back and
Forward walk the respondent's path through the same check.

It uses `window.location` and `history` by default, with the parameter named
by `param` (default `"step"`). To go through a router instead, pass all three
of these:

| Option      | Signature                   | Does                                                                                                  |
| ----------- | --------------------------- | ----------------------------------------------------------------------------------------------------- |
| `read`      | `() => string \| null`      | Returns the step id in the URL                                                                        |
| `write`     | `(id, { replace }) => void` | Puts a step id in the URL, replacing the entry or pushing a new one                                   |
| `subscribe` | `(onChange) => () => void`  | Calls `onChange` when the URL changes from outside (Back, Forward, a link) and returns an unsubscribe |

### Loading text step by step

A compiled form splits into a **flow map** (ids, types, rules, conditions) and
a **content pack** (the text). The lean engine runs the flow map and fetches
text as the respondent reaches each step:

```tsx
const engine = useEngine(
  { flow },
  { loadContent: (ids) => fetch(`/content?ids=${ids.join(",")}`).then((r) => r.json()) },
);
return <FormRenderer engine={engine} />;
```

It asks for the current step and the steps it can lead to in one call, never
asks for an id twice, and retries failures with backoff. While a step's text
is loading, `<FormRenderer>` shows `StepPlaceholder`, a fixed-height
placeholder marked `aria-busy`, so the page does not jump when the text
arrives. If loading fails, the placeholder becomes an alert with a Retry
button. `useContentStatus(engine)` gives the same `"ready" | "loading" |
"error"` status for your own UI.

### Layouts

`layout` frames the form. Pass a preset's name, or part of a layout object to
change one thing:

```tsx
<FormRenderer engine={engine} layout="stepper" />
<FormRenderer engine={engine} layout={{ navigation: "sticky", density: "compact" }} />
```

| Preset      | For                                                                     |
| ----------- | ----------------------------------------------------------------------- |
| `card`      | Most forms (the default): sections in cards, buttons pinned on phones   |
| `spread`    | Dense data entry on a wide screen: fields in rows of up to four         |
| `app-shell` | App-like screens: title and progress on top, actions pinned below       |
| `focus`     | One question at a time, large, with lettered choices                    |
| `split`     | A side panel with the section's intro and the journey, fields beside it |
| `stepper`   | A rail of steps with their status, clickable where the form allows      |
| `embed`     | Inside another page: no frame, no progress, no landmarks of its own     |
| `dialog`    | Inside a modal or drawer; `<FormDialog>` is a ready one                 |

`settings: { review: true }` in the schema adds a review of every answer,
grouped by section with Edit, before Submit, in any layout.

### Make it yours

Every level can be replaced, and none of them gives up accessibility:

- **`theme`**: colours, type, spacing and shape.
- **`messages`**: every word the renderer shows, to change or translate
  (`{ "nav.next": "Weiter" }`, or a function for an i18n library).
- **`slots`**: your own header, buttons, step rail, side panel, review
  summary, loading skeleton and more, given the same data ours use.
- **`components`**: your own field components, by type.
- **`useField(engine, id)`**: everything a hand-built field needs (value,
  errors, visibility, options, and the label / help / error props the
  built-in fields use).

### Loading

Field types and layout pieces load when a form first needs them. Meanwhile
the form shows a skeleton of the real step in its layout, after 150 ms, then
fades in. For server rendering, or to open a form at once, load ahead:

```ts
import { preloadFields } from "@squaredr/fieldcraft/react";
await preloadFields(schema, { layout: "stepper" });
```

In a framework with server components (Next.js App Router), `/react` is
client-only, so preload inside the client component and wait with React's
`use()`; the server then renders the real fields, not a skeleton:

```tsx
"use client";
import { use } from "react";
import { Form, preloadFields } from "@squaredr/fieldcraft/react";

const ready = preloadFields(schema, { layout: "card" });

export function Contact() {
  use(ready);
  return <Form schema={schema} onSubmit={save} />;
}
```

### Reference data

Country, phone and address fields work without any list. Pass the lists in
for more: the phone field's country picker, and address parts that follow
the country (ZIP code, PIN code, Province), its states as a list and its
postcode check:

```tsx
import { ADDRESS_FORMATS, COUNTRIES } from "@squaredr/fieldcraft/data";

<FormRenderer engine={engine} data={{ countries: COUNTRIES, addressFormats: ADDRESS_FORMATS }} />;
```

To fill the city from a postcode, pass `addressLookup`: your own service.
FieldCraft never calls one by itself.

## Engine only

```ts
import { createEngine } from "@squaredr/fieldcraft";

const engine = createEngine(schema, { onSubmit: save });
engine.setValue("name", "Ada");
engine.nextSection();
engine.subscribe((state) => render(state));
```

Compile a schema for the lean engine where forms are written, and ship the
flow map and content separately:

```ts
import { compile } from "@squaredr/fieldcraft";
const { flow, content, runtime } = compile(schema);
```

`runtime` holds what belongs in neither (secrets, endpoints, functions).
`@squaredr/fieldcraft/lean` runs the flow map without the compiler or zod, and
validates it as untrusted input before running it.

## Adapters

```ts
import {
  createPostgresAdapter,
  createPostgresDraftAdapter,
} from "@squaredr/fieldcraft/adapters/postgres";

const engine = createEngine(schema, {
  adapters: [createPostgresAdapter({ connectionString: process.env.DATABASE_URL! })],
  draftAdapter: createPostgresDraftAdapter({ connectionString: process.env.DATABASE_URL! }),
});
```

`/adapters/postgres` needs `postgres`, `drizzle-orm` and `@paralleldrive/cuid2`;
`/adapters/supabase` needs `@supabase/supabase-js`; `/adapters/webhook` needs
nothing. Import from the adapter's own subpath: `/adapters` re-exports all three
and so needs every client. Drafts saved through them keep the respondent's path, so a resumed
form continues on the same branch.

## Templates

```ts
import { allTemplates, contactForm } from "@squaredr/fieldcraft/templates";

<Form schema={contactForm.schema} onSubmit={save} />;
```

## Telemetry

Outside the browser, the engine sends anonymous usage data by default: field
types used, schema size, feature flags and versions. It never sends schema
content, labels or answers, and it never runs in a browser, so nothing comes
from your respondents. It says so once per process, in the console. Turn it
off with `telemetry: false` in the engine options, or
`FIELDCRAFT_TELEMETRY_ENABLED=false`.

## Licence

MIT. The address formats in `@squaredr/fieldcraft/data` come from Google's
libaddressinput data, licensed CC BY 4.0; see `NOTICE`.

Docs: [fieldcraft.squaredr.tech/docs](https://fieldcraft.squaredr.tech/docs)
