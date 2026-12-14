---
title: Migrating from 1.x
description: What changes when you move from @squaredr/fieldcraft-core and -react 1.x to @squaredr/fieldcraft 2.0, and what to check.
---

## Packages

| 1.x | 2.0 |
|---|---|
| `@squaredr/fieldcraft-core` | `@squaredr/fieldcraft` |
| `@squaredr/fieldcraft-react` | `@squaredr/fieldcraft/react` |
| `@squaredr/fieldcraft-react/styles.css` | `@squaredr/fieldcraft/react/styles.css` |
| `@squaredr/fieldcraft-adapters` | The adapter you use: `@squaredr/fieldcraft/adapters/postgres`, `/adapters/supabase` or `/adapters/webhook`. |
| `@squaredr/fieldcraft-templates` | `@squaredr/fieldcraft/templates` |

```bash
npm uninstall @squaredr/fieldcraft-core @squaredr/fieldcraft-react
npm install @squaredr/fieldcraft react react-dom radix-ui dompurify
```

Using the adapters or templates? Uninstall `@squaredr/fieldcraft-adapters` and `@squaredr/fieldcraft-templates` too (both are part of `@squaredr/fieldcraft` now); and keep your database client installed (`postgres`, `drizzle-orm` and `@paralleldrive/cuid2` for Postgres, `@supabase/supabase-js` for Supabase): they are optional peers of `@squaredr/fieldcraft`.

Then change the imports. Engine types and functions come from `@squaredr/fieldcraft`; components and hooks from `@squaredr/fieldcraft/react`; the country and timezone lists (`COUNTRIES`, `TIMEZONES`) from `@squaredr/fieldcraft/data`.

## Components and hooks

| 1.x | 2.0 | Notes |
|---|---|---|
| `<FormEngineRenderer schema>` | `<Form schema>` | The old name still works. |
| `useFormEngine(schema)` | `useEngine(schema)` + `<FormRenderer engine>` | `useEngine` returns the real engine, every method. `useFormEngine` still works. |
| `onReady` + `onStateChange` to reach the engine | `useEngine`, then `useEngineState(engine, select?)` | Re-renders only when the selected state changes. |

## Field components moved

Field components (`ShortTextField`…), `defaultRegistry`, the UI parts (`Button`, `Input`, `Select`…), `FieldWrapper`, `fieldAria` and `FormattedText` now come from `@squaredr/fieldcraft/react/fields`:

```ts
import { defaultRegistry, FieldWrapper } from '@squaredr/fieldcraft/react/fields'
```

Forms need nothing: the renderer loads the built-in fields a form uses by itself.

## Removed

- `DEPRECATED_FIELD_TYPES`, `REPLACED_FIELD_TYPES` and `DEPRECATION_REMOVAL_DATE`. The plan to move field types out of the free package was cancelled; every field type stays.
- The deprecation warnings 1.x printed for those field types.
- The console banner printed on import.
- The `/testing` subpath (`createTestSchema`, `createMockAdapter`) and the `/validators` subpath. `createValidatorRegistry` and the `ValidatorRegistry` type come from `@squaredr/fieldcraft`; `runBuiltInRule` is no longer public.
- `Calendar` and `CalendarDayButton` from the UI parts. They wrap `react-day-picker`, which is bundled, so their props could not be typed without it; for a calendar in your own field, use `react-day-picker` directly.

## Behaviour that changes

Check these if your forms use them:

- **`layout.width: "half"` / `"third"` now share a row.** In 1.x a half-width field stayed on its own row. Fields now sit on a 12-column grid. See [Schema anatomy](/docs/core-concepts/schema-anatomy#layout).
- **`layout.className` and `layout.style` now apply.** 1.x dropped them while reading the schema.
- **`theme.layout` settings now apply.** `maxWidth` and `alignment` did nothing in 1.x, and `progressPosition` worked only as `"none"` in stepped mode. A theme that sets them now gets them. See [Theming](/docs/react/theming).
- **Display fields show in conversational mode.** 1.x skipped them silently. A welcome screen is now the first step (set `step: false` to show it above the first question instead), and info blocks, images, video and rich text appear above the question after them. Mark any of them `step: true` to give it its own screen. Progress counts these steps.
- **`settings.showProgress: false` hides progress in conversational mode too.** 1.x always showed the counter and bar there.
- **A failed submit shows each field's error** under the field, not only in the summary at the top, and every message for a field is listed, not just the first.
- **URL fields store `https://` with the address.** The prefix is shown inside the field; typing `acme.com` stores `https://acme.com`. Set `config: { type: "url", prefix: false }` for the 1.x behaviour. Phone fields can show a country's flag and dial code (`config.country`) and store the code with the number.
- **`phone_international` is now an alias of `phone`** (one phone field), and its stored value changed from `{ countryCode, number }` to a string with the dial code, `"+44 7700 900123"`. Old values are still read; if your server parses the object, update it. `defaultCountry` still works; `phone` calls it `country`, and `lockCountry: true` fixes it.
- **The phone field's country picker needs the country data passed in.** The country list moved out of the engine to `@squaredr/fieldcraft/data`, so apps that do not use it no longer download it. Pass it to get 1.x's picker and dial codes: `import { COUNTRIES } from '@squaredr/fieldcraft/data'` and `<FormRenderer data={{ countries: COUNTRIES }} />`. Without it, a phone field shows the `dialCode` you set in its config, or is a plain phone input. Country fields work either way; without the data, the browser names the countries.
- **Database drafts keep the path: add two columns.** The Postgres and Supabase draft adapters now store `footprint` and `footprint_index`. Run `alter table formengine_drafts add column footprint json, add column footprint_index integer;` (your table name if you set one) before deploying, or saving a draft fails. Old drafts still load.
- **The Postgres adapters' `table` option now works.** In 1.x it was accepted and ignored: responses and drafts always went to `formengine_responses` and `formengine_drafts`. If you set `table` and your data is in the default tables, move it or remove the option.
- **Drafts save and resume by themselves in a browser.** 1.x saved a draft only with `autoSaveIntervalMs` or `saveDraft()`, and a new random session id on every page load meant a reload never found it. Now a draft saves a second after the last change, under one id per form kept in the browser, and a reload offers Resume or Start over (`resumeDraft="auto"` resumes without asking). `settings.allowDraftSave: false` turns it off; a `sessionToken` you pass is still used as is.
- **Webhook headers are `X-FieldCraft-*`.** `X-FormEngine-Signature`, `-Event` and `-Timestamp` are now `X-FieldCraft-Signature` (still `sha256=<hex>`), `X-FieldCraft-Event` and `X-FieldCraft-Timestamp`. The signature now covers the timestamp too (`${timestamp}.${body}`), so an endpoint that checked the body alone rejects every request: check with `verifyWebhook` from `@squaredr/fieldcraft/adapters/webhook`. Update your endpoint before deploying.
- **The step counter follows the respondent's path.** In 1.x it counted every visible section (or question), so after a jump rule skipped a section the counter read "Step 3 of 3" on the second step and the bar jumped to 100%. Now it reads "Step 2 of 2", and the count changes as answers change the route. `progressPercent` and `questionProgressPercent` follow it; the new `stepNumber` and `stepCount` in the state (and `useSectionProgress`) give the figures. If you built a counter from `currentSectionIndex` and `totalVisibleSections`, switch to these.
- **DOM ids carry a prefix per form.** A field's element id was its question id (`email`), so two forms on one page shared ids and a label could point at the other form's field. Each form now prefixes its ids. If your CSS or scripts select a field by id (`#email`), select it by `[data-field-id="email"]` or a class instead; a custom field builds its ids from `fieldDomId(field)` (from `/react/fields`), as `fieldAria` does.
- **Info blocks are notes, not alerts.** Warning and error info blocks had `role="alert"`, so screen readers interrupted with them every time their step appeared. They are `role="note"` now, like the other variants.
- **NPS, opinion scale and yes/no radios work with arrow keys.** One Tab stop per question; arrows move and choose, Home and End jump to the ends, as for other radio groups.
- **The address field changed.** Each part has a visible label (1.x used placeholders only); the layout is the street lines, then postcode, city, state and country in one row (two columns on tablets, one on phones); and the country is the searchable picker, storing the two-letter code (`"IN"`) where 1.x stored whatever was typed. `provider`, `apiKey` and `autocomplete` in its config never did anything; to fill the city from the postcode, pass `addressLookup` (see [Reference data](/docs/react/form-renderer#filling-the-city-from-the-postcode)).
- **Country is a searchable combobox.** Type to filter, arrow keys, Enter to pick. The stored value is still the two-letter code.
- **Dropdowns and popovers follow the theme**, and long select lists open below the field with a capped, scrolling height. In 1.x they opened light on dark themes and could grow to the height of the page.
- **`theme.colors.inputBackground` now applies** to text inputs, textareas and select triggers. 1.x ignored it and drew them transparent.
- **Warning and success colours follow the theme** (`theme.colors.warning`, `.success`), so they read correctly on dark themes.
- **Answers the respondent took back are not submitted.** In 1.x, an answer on a branch they left (a question now hidden, or a section a jump rule no longer reaches) was still sent. Now only the final path's answers are; scores follow. If you read such values on your server, they are gone. See [Schema anatomy](/docs/core-concepts/schema-anatomy#only-the-final-path-is-sent).
- **A hidden answer counts as unanswered for all logic.** In 1.x a question shown because of an answer that was then hidden stayed on screen, and calculations still used the hidden answer. Now conditions, rules, calculations and scores read only visible answers (`state.activeValues`). See [Conditional logic](/docs/core-concepts/conditional-logic#a-hidden-answer-counts-as-unanswered).
- **On phones, the buttons are pinned to the bottom of the screen** (768px and narrower), so Next and Submit are always in reach on a long step. Wider screens are unchanged. To keep them under the step as in 1.x, pass `layout={{ navigation: 'inline' }}`.
- **Section cards have a hairline border** in the theme's border colour (`theme.colors.border`). In 1.x a card was only a background and a faint shadow, so it disappeared on a page the same colour as the card. If you styled your own border around sections, remove one of the two.
- **Back follows the path the respondent took** in stepped mode, rather than the list of sections visited.
- **Drafts save the path**, so a resumed form opens at the exact step. Drafts saved by 1.x still load.
- **A submission sent twice is stored once.** Each response has a `responseId` that stays the same when it is sent again; the HTTP and webhook adapters send it as `Idempotency-Key`. **The Supabase responses table needs a `response_id` column**: run `alter table formengine_responses add column response_id text unique;` (your table name if you set one) before deploying, or saving a response fails. The Postgres adapter uses the id as the row's `id`, so its table is unchanged. See [Sent again, stored once](/docs/submission/adapters-overview#sent-again-stored-once).
- **The HTTP, webhook and schema adapters do not follow redirects.** A redirect would carry the request's headers to another address, so it now fails at once. If your endpoint redirects (`http://` to `https://`, or a trailing slash), use its final URL.
- **The webhook adapter no longer retries a 4xx answer** other than 408 and 429: the request was refused, and sending it again cannot succeed.
- **`FormEngineSchemaError.issues` are plain `{ path, message, code }` objects** (type `SchemaIssue`). In 1.x they were zod's issue objects with extra fields such as `expected` or `minimum`; read only these three. The wording of the default messages changed too (`Invalid input: expected string, received number`), so do not match on message text. See [Server validation](/docs/submission/server-validation#reading-the-problems).

## New in 2.0

- [Layouts](/docs/react/layouts): `<FormRenderer layout>`.
- [Step URLs](/docs/react/step-urls): the current step in the URL, guarded by `engine.goToStep`.
- [Flow maps](/docs/core-concepts/flow-map): run a form from a compiled flow map and load its text step by step.
