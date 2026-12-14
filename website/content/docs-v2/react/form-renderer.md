---
title: Form and FormRenderer
description: Draw a form in one line with <Form>, or hold the engine yourself with useEngine and draw it with <FormRenderer>.
---

There are two ways to put a form on the page:

- **`<Form schema>`** creates the engine and draws it. Use it when the form looks after itself.
- **`useEngine` + `<FormRenderer engine>`**: you create the engine, keep it, and pass it in. Use it when your code needs the engine: to read its state, drive navigation, put the step in the URL, or load text step by step.

## `<Form>`

```tsx
'use client'

import { Form } from '@squaredr/fieldcraft/react'
import schema from './contact-form.json'

export default function ContactPage() {
  return (
    <Form
      schema={schema}
      onSubmit={async (response) => {
        await fetch('/api/submit', { method: 'POST', body: JSON.stringify(response) })
      }}
    />
  )
}
```

`<Form>` takes the engine options (below) and every `<FormRenderer>` prop except `engine`. `<FormEngineRenderer>`, its 1.x name, still works.

## `useEngine` + `<FormRenderer>`

```tsx
'use client'

import { FormRenderer, useEngine, useEngineState } from '@squaredr/fieldcraft/react'

export function ContactForm() {
  const engine = useEngine(schema, { onSubmit: save })
  const name = useEngineState(engine, (state) => state.values.name)

  return (
    <>
      {name ? <p>Thanks, {String(name)}</p> : null}
      <FormRenderer engine={engine} />
    </>
  )
}
```

- **`useEngine(schema, options?)`** creates the engine once and returns it as it is: every method, no wrapper. Later changes to its arguments are ignored; to start a different form, change the component's `key`. The engine is not destroyed on unmount, so React Strict Mode's double mount is safe.
- **`useEngine({ flow, content? }, options?)`** creates the lean engine from a compiled flow map instead. See [Flow maps](/docs/core-concepts/flow-map).
- **`<FormRenderer engine>`** draws an engine it is given and never owns it. It also accepts an engine from `createEngine` or `createFlowEngine`.

See [Hooks](/docs/react/hooks) for `useEngineState` and the rest.

## Engine options

Passed to `useEngine` as its second argument, or to `<Form>` as props. Only `useEngine` (or `createEngine`) takes `formatValue`, the engine's `messages` (validation text; `<Form>`'s `messages` prop is the renderer's text), `onValidationComplete`, and the lean engine's `loadContent`; with `<Form>`, hold the engine yourself when you need those.

### Submission

| Option | Type | Description |
|---|---|---|
| `onSubmit` | `(response: FormResponse) => void \| Promise<void>` | Called with the full response when the form is submitted. |
| `adapters` | `SubmitAdapter \| SubmitAdapter[]` | Submission adapters (HTTP, Supabase, Postgres, webhook), run in parallel on submit. |
| `beforeSubmit` | `(response) => FormResponse \| false \| Promise<…>` | Change the response before it reaches the adapters, or return `false` to cancel. |

### Data

| Option | Type | Description |
|---|---|---|
| `prefill` (`<Form>`) / `prefillValues` (`useEngine`) | `Record<string, unknown>` | Values to start with, keyed by field id. |
| `initialValues` | `Record<string, unknown>` | Starting values. See [Drafts and prefill](/docs/submission/drafts-and-prefill) for how they combine with prefill. |

### Validators

| Option | Type | Description |
|---|---|---|
| `validators` | `Record<string, CustomValidator>` | Custom sync validators, referenced as `{ type: 'custom', name }`. |
| `asyncValidators` | `Record<string, AsyncValidator>` | Custom async validators, referenced as `{ type: 'async', … }`. |

### Drafts

| Option | Type | Description |
|---|---|---|
| `sessionToken` | `string` | Scopes drafts to a user or session, on any device that passes it. Without one, a browser keeps one per form, so a reload finds its draft. |
| `draftAdapter` | `DraftAdapter` | Server-side draft storage, for drafts that follow a respondent across devices. |
| `autoSaveIntervalMs` | `number` | Save a draft at this interval. |
| `draftMigrations` | `Record<string, (draft) => DraftSnapshot>` | Upgrade drafts saved against an older schema version. |

Drafts are on unless the schema sets `settings.allowDraftSave: false`: in a browser the draft saves a second after each change, and a reload offers Resume (`resumeDraft="auto"` resumes without asking). A draft records the respondent's path, so it resumes at the exact step. See [Drafts and prefill](/docs/submission/drafts-and-prefill).

### Events and analytics

| Option | Type | Description |
|---|---|---|
| `onSectionChange` | `(sectionId, index) => void` | The current section changed. |
| `onFieldChange` | `(fieldId, value) => void` | A value changed. |
| `onStateChange` | `(state: FormState) => void` | Any state change. Fires often; prefer `useEngineState`. |
| `onEvent` | `(event: FieldCraftEvent) => void` | Every engine event, for logging. |
| `analytics` | `AnalyticsAdapter` | Views, starts, field interactions, submissions, abandonment. |
| `metadata` | `Record<string, unknown>` | Attached to responses and analytics events. |
| `telemetry` | `boolean` | Anonymous usage data, outside the browser only. Default on; see [Telemetry](/docs/core-concepts/telemetry). |

## `<FormRenderer>` props

| Prop | Type | Description |
|---|---|---|
| `engine` | `FormEngine` | The engine to draw. Required. |
| `layout` | `"card" \| Partial<Layout>` | How the form is framed: progress, navigation, width and field placement. Default `"card"`. See [Layouts](/docs/react/layouts). |
| `theme` | `FormEngineTheme` | Colours, typography, spacing, shape and layout settings. See [Theming](/docs/react/theming). |
| `className` | `string` | A class on the `<form>` element. |
| `components` | `FieldRegistry` | Your field components, merged over the built-in ones. |
| `data` | `ReferenceData` | Reference lists for the fields that use them, such as `{ countries: COUNTRIES }` from `@squaredr/fieldcraft/data`. See [Reference data](#reference-data). |
| `addressLookup` | `({ country, postcode }) => Promise<{ city?, state? } \| null>` | Your address service, asked when a complete postcode is entered. See [Reference data](#reference-data). |
| `resumeDraft` | `'ask' \| 'auto'` | A saved draft found on opening: offer Resume / Start over (`'ask'`, the default), or resume it without asking. |
| `onUnsupportedField` | `(fieldType, fieldId) => void` | The schema names a type with no component. That field renders nothing in production, so this is how you find out. |
| `onReady` | `(engine) => void` | Called once, with the engine. |
| `onValidationError` | `(errors: Record<string, string[]>) => void` | A submit failed validation. |
| `onSubmitError` | `(detail: SubmitErrorDetail) => void \| false` | A submit failed for a reason the respondent cannot fix. See below. |
| `submitErrorLabel` | `string` | Replaces the built-in delivery-failure message (for translation). |
| `prevLabel` / `nextLabel` / `submitLabel` | `string` | Button labels. Defaults: Back, Next, Submit. |
| `autoFocus` | `boolean` | Focus the first field of each step. |
| `autoAdvance` | `boolean \| { delay?, types? }` | Conversational mode: move on once a choice is made. Default `true`: 350 ms, on the types in `defaultAutoAdvanceTypes` (single select, yes/no, rating, NPS, opinion scale, Likert, dropdown, country). Set `delay` in milliseconds, or `types` to your own list (`[...defaultAutoAdvanceTypes, 'my_type']`). |
| `hideNavigation` | `boolean` | Hide the built-in buttons. Same as `layout={{ navigation: "none" }}`. |

## Display modes

The engine's `settings.displayMode` decides how the form moves; `<FormRenderer>` draws each:

- **stepped** (default): one section per step, Back / Next, a progress bar.
- **classic**: every visible section at once, Submit at the end.
- **conversational**: one question per step, Enter to continue, question progress.

See [Display modes](/docs/core-concepts/display-modes).

## Errors

When a field fails validation, every message for it is listed under the field, not only the first. A failed submit marks every visible field, so each one in error shows its message and is announced to screen readers, as well as appearing in the summary at the top.

## Loading text step by step

With a lean engine that loads its text as the respondent moves (see [Flow maps](/docs/core-concepts/flow-map)), `<FormRenderer>` handles the wait:

- While a step's text loads, a fixed-height placeholder stands in, marked busy for assistive technology, so nothing jumps when the text arrives.
- If loading fails, the placeholder becomes an alert with a Retry button.

The placeholder is exported as `StepPlaceholder` for your own UI, and `useContentStatus(engine)` gives the same `"ready" | "loading" | "error"` status.

## Field loading

The renderer loads the built-in field components a form uses, in one batch, before it draws, so an app downloads only the fields its forms contain (a form without a date field never downloads the date picker). The renderer's own pieces that only some forms use load the same way, in the same batch: the `stepper` rail, the `split` panel, the `focus` chapter header, the review step and the conversational renderer. A `card` form never downloads the stepper. While anything loads, the skeleton stands in (see [Loading](/docs/react/loading)), with Retry if loading fails. Anything already loaded renders at once.

To load ahead of time, for server rendering or to warm a form before it opens:

```ts
import { preloadFields } from '@squaredr/fieldcraft/react'

await preloadFields(schema, { layout: 'stepper' })   // or a list of types, or 'all'
```

Pass the `layout` you render with, so its pieces load too; `'all'` loads every field and every piece.

In a framework with server components (Next.js App Router), `/react` is
client-only, so preload inside the client component and wait with React's
`use()`; the server then renders the real fields, not a skeleton:

```tsx
"use client";
import { use } from 'react';
import { Form, preloadFields } from '@squaredr/fieldcraft/react';

const ready = preloadFields(schema, { layout: 'card' });

export function Contact() {
  use(ready);
  return <Form schema={schema} onSubmit={save} />;
}
```


Components you pass through `components` are used as given and never fetched.

## Reference data

Fields that need a list work without one, from what the browser knows, and do more when you pass the list in. Only apps that import a list download it.

```tsx
import { ADDRESS_FORMATS, COUNTRIES } from '@squaredr/fieldcraft/data'

<FormRenderer engine={engine} data={{ countries: COUNTRIES, addressFormats: ADDRESS_FORMATS }} />
```

| Field | Without data | With `countries` |
|---|---|---|
| `country_select` | All 244 countries, named by the browser in `settings.locale` (English when unset) | The list's names, or your own list |
| `phone` | The `dialCode` from its config (`{ country: 'GB', dialCode: '+44' }`), or a plain phone input | A searchable country picker; the dial code follows the country |

| Field | Without data | With `addressFormats` |
|---|---|---|
| `address` | Generic parts: Street address, City, State / Province, ZIP / Postal; the state is typed | The country's own names (ZIP code, PIN code, Province, Prefecture, Post town…), only the parts it uses, its states as a list (in Latin script unless the form's `settings.locale` is the country's language), and a postcode check with the country's example. A complete postcode picks the state |

A complete example, an Indian address and a phone number:

```tsx
import { Form, type FormEngineSchema } from '@squaredr/fieldcraft/react'
import { ADDRESS_FORMATS, COUNTRIES } from '@squaredr/fieldcraft/data'

const schema = {
  id: 'delivery',
  version: '1.0.0',
  title: 'Delivery',
  submitAction: { type: 'callback' },
  sections: [
    {
      id: 'where',
      title: 'Where to',
      questions: [
        { id: 'home', type: 'address', label: 'Address', required: true,
          config: { type: 'address', defaultCountry: 'IN' } },
        { id: 'mobile', type: 'phone', label: 'Mobile',
          config: { type: 'phone', country: 'IN' } },
      ],
    },
  ],
} satisfies FormEngineSchema

<Form schema={schema} data={{ countries: COUNTRIES, addressFormats: ADDRESS_FORMATS }} onSubmit={save} />
```

Typing the PIN 110001 selects Delhi; the phone field's country picker (accessible name "Country code", the `phone.countryCode` message) lists every country with its dial code. The address is stored as `{ street, street2, city, state, zip, country }`, with `state` and `country` as codes.

Pass any list of the same shape (`{ code, name, phone }`) to rename, translate or shorten it. `useReferenceData()` gives your own fields what was passed in. `@squaredr/fieldcraft/data` also has `TIMEZONES`.

The address formats come from Google's open address data (libaddressinput, the data Chrome and Android use), licensed CC BY 4.0; the credit is in the package's `NOTICE` file. They are part of the package: nothing is fetched while a form runs.

### Filling the city from the postcode

The data knows which state a postcode belongs to, not which city. To fill the city, pass your own address service; FieldCraft never calls one by itself:

```tsx
<FormRenderer
  engine={engine}
  data={{ countries: COUNTRIES, addressFormats: ADDRESS_FORMATS }}
  addressLookup={async ({ country, postcode }) => {
    const res = await fetch(`/api/postcode?country=${country}&code=${postcode}`)
    return res.ok ? res.json() : null   // { city?, state? }
  }}
/>
```

It is asked once the postcode is complete and valid for the country. A city the respondent typed is never replaced. The labels are messages (`address.label.zip`, `address.label.pin`, `address.label.province`…, and `address.postalInvalid`).

## Your own navigation

Hold the engine, hide the built-in buttons, and drive it from your UI:

```tsx
'use client'

import { FormRenderer, useEngine, useEngineState } from '@squaredr/fieldcraft/react'

export function CustomNavForm({ schema }) {
  const engine = useEngine(schema, { onSubmit: save })
  const state = useEngineState(engine)
  const last = state.currentSectionIndex === state.totalVisibleSections - 1

  return (
    <>
      <FormRenderer engine={engine} layout={{ navigation: 'none' }} />
      <div className="my-buttons">
        <button type="button" onClick={() => engine.prevSection()} disabled={!state.canGoPrev}>
          Back
        </button>
        {last ? (
          <button type="button" onClick={() => engine.submit()} disabled={state.isSubmitting}>
            {state.isSubmitting ? 'Sending…' : 'Send'}
          </button>
        ) : (
          <button type="button" onClick={() => engine.nextSection()}>
            Continue
          </button>
        )}
      </div>
    </>
  )
}
```

Your buttons sit outside the renderer's `<form>`, so give them `type="button"`: a button that also submits the form would move twice.

## Handling submission failures

A submission can fail three ways, and they are not the same problem.

| Cause | Where it goes | Can the respondent fix it? |
|---|---|---|
| A field is invalid | `onValidationError` | Yes |
| The adapter failed: network, 5xx, timeout | `onSubmitError`, `kind: "delivery"` | No |
| Your `beforeSubmit` returned `false` | `onSubmitError`, `kind: "cancelled"` | Not a failure: you stopped it |

```ts
type SubmitErrorDetail = {
  kind: 'delivery' | 'cancelled'
  message: string // the adapters' messages, joined
  adapterResults: { adapterName: string; success: boolean; error?: string }[]
  response?: FormResponse // currently always undefined
}
```

```tsx
// 1. Nothing: the respondent sees the built-in message.
<Form schema={schema} adapters={adapters} />

// 2. Log it and keep the built-in message: return nothing.
<Form schema={schema} adapters={adapters} onSubmitError={(detail) => report(detail)} />

// 3. Take over: return false.
<Form
  schema={schema}
  adapters={adapters}
  onSubmitError={(detail) => {
    if (detail.kind === 'cancelled') return false
    toast.error('Could not save. Retrying shortly.')
    return false
  }}
/>
```

The built-in message is deliberately generic ("We couldn't send your response. Please try again.") and never shows `detail.message`: raw adapter text can contain hostnames, ports and driver errors. The detail goes to you; the reassurance goes to the respondent. Change the wording with `submitErrorLabel`, but keep it safe to display.

`detail.response` is always `undefined` for now: the renderer cannot rebuild the response faithfully (the engine adds a session token, a completion time and merged metadata). Handle `undefined`.

## Next steps

- [Layouts](/docs/react/layouts): progress, navigation, width and field placement
- [Hooks](/docs/react/hooks): `useEngine`, `useEngineState`, `useStepUrl` and the field hooks
- [Theming](/docs/react/theming): colours, type, shape and layout settings
- [Custom field types](/docs/react/custom-field-types): your own field components
