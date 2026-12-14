# Changelog

## [2.0.0] - 2026-12-14

The single `@squaredr/fieldcraft` package. It replaces `@squaredr/fieldcraft-core`,
`-react`, `-adapters` and `-templates`, which are maintained until 31 December 2027
(security fixes and fixes for serious bugs). Moving from 1.x:
https://fieldcraft.squaredr.tech/docs/migrating-from-1x

**Telemetry** is on by default on Node and edge runtimes and off in the browser,
as in 1.x 1.14.0. Set `FIELDCRAFT_TELEMETRY_ENABLED=false` or pass
`telemetry: false` to turn it off: https://fieldcraft.squaredr.tech/docs/core-concepts/telemetry

### Security

- **Telemetry no longer names custom field types.** It counted field types
  by name, so a developer's own type (`acme_salary_band`) was sent as written;
  built-in types are still named, the rest are counted as `custom`.

- **`drizzle-orm` 0.45.2 or later.** Earlier versions escape SQL identifiers
  improperly (GHSA-gpj5-g38j-94v9), so a table name could carry SQL; the peer
  range started at 0.35.

- **Slow schema regexes are refused.** A regex that repeats a group ending
  in an open-ended repeat, such as `(a+)+`, takes exponential time on some
  answers: `validateSchema` refuses it in pattern rules and `matches`
  conditions, and the engine does not run one it meets anyway. An answer over
  10,000 characters is not tested against a schema regex.

- **Video embeds are sandboxed.** YouTube and Vimeo iframes get only what
  their players need (scripts, same-origin, presentation, popups), so an embed
  cannot navigate the page. A `poster` URL is checked like `src`, and `muted`
  without `autoplay` no longer builds a broken embed URL.

- **`__proto__`, `constructor` and `prototype` are refused as section and
  question ids** by `validateSchema`. Answers are kept in objects keyed by
  these ids, where those keys are unsafe; the flow compiler already refused them.

- **Requests no longer follow redirects.** The HTTP, webhook and schema
  adapters send `redirect: "manual"` and fail at once on a redirect, which
  would carry their headers (an API key, a token) to another address.
- **Schema ids are encoded in schema adapter URLs**, so an id such as
  `a/../b` cannot change which endpoint is called.

- **Webhook requests cannot be replayed later.** The signature now covers
  the timestamp the adapter sends as well as the body (`${timestamp}.${body}`,
  fresh on each attempt), and the new `verifyWebhook` checks both, in constant
  time, refusing a request more than 5 minutes old; it returns the
  `Idempotency-Key` so a receiver can drop a repeat within that window. The
  adapter throws when created with an empty secret. `/adapters/webhook` no
  longer exports the retry internals `sleep` and `calculateDelay`.

- **Encryption in the Postgres and Supabase adapters never falls back to
  plain text.** Postgres now honours `encryptFields` (it encrypted the whole
  payload and ignored the list); both adapters encrypt the listed fields with
  `encryptFields` and a key, or all the answers with a key alone. Both throw
  when created if `encryptFields` has no key, if `encryptionKey` is passed but
  empty (an unset environment variable), or if the key is not 32 bytes, where
  they used to store plain text silently. Decryption requires the full 16-byte
  authentication tag. Both subpaths export `encrypt`, `decrypt`,
  `encryptFields` and `decryptFields`.

- **zod 4.6.7, validated through `zod/mini`.** zod before 4.6.6 could run a
  server out of memory on a schema with a huge array (GHSA-mrhx-c7xc-m3w5).
  The engine is also smaller for it: 30.0 KB gzipped with the schema check,
  against 30.6 KB for 1.x core on zod 3. Messages stay in English without
  touching the zod configuration of the app around it.

- **URLs from a schema can no longer run script.** Links, redirects and media
  sources (thank-you `redirectUrl`, image `link`/`src`, video `src`, welcome
  and thank-you images, completion links, captured images) accept only
  `http:`, `https:`, `mailto:`, `tel:` and relative URLs, plus image `data:`
  and `blob:` for media. A `javascript:` redirect used to run on the
  thank-you screen without a click.
- **Answers inserted into markdown rich text stay text.** The markdown source
  is HTML-escaped before it is converted, so `{{answer}}` can no longer add
  links or styled overlays. Markdown links that could run script keep only
  their text.
- **Markdown renders on the server.** DOMPurify cannot run without a DOM, so
  server rendering threw on any markdown label or rich-text block. Markdown is
  now safe by construction and renders anywhere; raw-HTML rich text renders
  after it mounts in the browser.
- **Drafts never store passwords, card details, signatures, photos or files**
  (`short_text` with `inputType: "password"`, `payment`, `signature`,
  `image_capture`, `file_upload`).
- The bundled third-party code (date-fns, react-day-picker, lucide-react,
  class-variance-authority, clsx, tailwind-merge, @date-fns/tz) now ships with
  its licences in NOTICE, and source maps no longer carry build-machine paths.

### Added

- **Engine** ported from `@squaredr/fieldcraft-core`. `createEngine(schema)`
  behaves exactly as in 1.x, and core's test suite passes unchanged.
- **Flow map.** `compile(schema)` splits a schema into `flow` (the logic, with
  ids, type codes, rules and conditions), `content` (the text) and `runtime`
  (secrets, endpoints and functions, which go in neither). `expand()` rebuilds
  the schema exactly, and `decode(flow)` gives the text-free view.
- **`validateFlow` / `validateContent`**, which check a flow map or content
  pack as untrusted input: forbidden keys, size and depth limits, references,
  and argument and value types.
- **`createFlowEngine({ flow, content?, runtime? })`**, which runs a form from
  a flow map.
- **`@squaredr/fieldcraft/lean`**, the runtime-only entry, without zod or the
  compiler.
- **Content added while the form runs.** `createFlowEngine` returns a
  `LeanEngine` with `addContent(pack)`, `hasContent(id)` and
  `onContentChange(listener)`. A pack can be partial. It is validated before
  anything changes, and merging never touches values, position or footprint.
- **`engine.getNextCandidates()`** (on `LeanEngine`) lists the steps the
  current step can lead to: question ids in conversational mode, section ids
  in stepped mode, and none in classic mode, which shows every section at
  once. Content for them can then be fetched while the respondent
  answers. A condition on a field that can still change on this step, or on
  a calculated field built from one, counts both ways; other conditions are
  decided by the current values.
- **`createFlowEngine({ flow }, { loadContent })`** fetches text by itself,
  so per-step loading is opt-in. It requests the current step plus the steps
  it can lead to in one call, and never requests an id twice. Failures retry
  with backoff (`retry: { attempts, delayMs }`, default 2 retries from
  500 ms), and a response that leaves ids out is retried for those ids only.
  `getContentState()` returns `{ status: "ready" | "loading" | "error",
error? }` for the current step as a stable snapshot.
  `onContentStateChange()` and `retryContent()` complete it. A failed
  prefetch never marks the current step as failed. `prefetch: false` loads
  only the current step.
- **`engine.goToStep(id)` / `engine.canGoToStep(id)`**, the deep-link
  guard. A URL can name a step: a question id in conversational mode, a
  section id in stepped mode. `goToStep` moves there only if the
  respondent has reached it:
  - it is on their path and still shown;
  - going forward passes no step that is no longer valid.

  Otherwise it returns `false` and changes nothing, so a router can put
  the URL back. Classic mode has no steps and always refuses.

- **Drafts carry the path.** `saveDraft()` stores `footprint` and
  `footprintIndex`, and `loadDraft()` resumes on the exact path, at the
  exact step: the question in conversational mode, the section in stepped
  mode. The saved path is checked, not trusted:
  - it is dropped if malformed or if it does not start at the form's first
    step;
  - it is cut where the restored answers no longer lead.

  Drafts saved without a path, by 1.x, still load. The built-in Postgres
  and Supabase draft adapters do not store the path yet, so drafts saved
  through them resume as before.

### Added — React (`@squaredr/fieldcraft/react`)

- **`/react` is part of the package.** Install it with
  `npm i @squaredr/fieldcraft react react-dom radix-ui dompurify`; those four
  are optional peers, so engine-only installs stay at zod. Import the styles
  from `@squaredr/fieldcraft/react/styles.css`. The entry is marked
  `"use client"`; the engine entries are not and never import React. `/react`
  imports the engine by name, so an app gets a single engine. A contract check
  runs after every build (`scripts/check-dist.mjs`): exports, server safety,
  one engine, the stylesheet in `sideEffects`, optional peers, a real import,
  and size budgets. `/react` is 97.2 KB gzipped (budget 100) and the styles
  are 9.4 KB (budget 12).

- **The caller holds the engine.** `useEngine(schema | { flow, content? },
options)` creates the engine once and returns the real object: full or
  lean, every method. `<FormRenderer engine={engine} />` draws an engine it
  is given and never owns it. `<Form schema>` is the one-liner, and the 1.x
  `<FormEngineRenderer>` stays as an alias for migration.
- **Lean loading in the form.** While a step's text loads, a fixed-size
  placeholder stands in (`StepPlaceholder`, `aria-busy`). A failure shows
  an alert with Retry, and arriving text re-renders the step.
- **`useEngineState(engine, selector?, isEqual?)`** re-renders a component
  only when its slice of state changes.
- **`useStepUrl(engine, options?)`** keeps the current step in the URL
  (`?step=`; a question id in conversational mode, a section id in stepped
  mode). A step named in the URL opens only if `goToStep` allows it;
  otherwise the URL is put back. Moving pushes a history entry, so Back and
  Forward walk the path through the same guard. Classic mode is not synced.
  Works with any router via `read` / `write` / `subscribe`.
- The stylesheet ships separately as `@squaredr/fieldcraft/react/styles.css`.
- **Layouts: the model.** `<FormRenderer layout>` takes a preset name or
  part of a layout, a plain object (`layouts.card` is
  `{ shell: "card", progress: "top", navigation: "inline" }`). `card` is the
  default and draws exactly what 1.x drew; seven frozen baselines check it.
  `progress` (`top` / `bottom` / `none`) and `navigation` (`inline` / `none`)
  work in every display mode, and `maxWidth` / `align` size and place the
  form. `hideNavigation` and `settings.showProgress: false` still work, and
  win. More layouts and values arrive as they are built; the type lists only
  what works. **Behaviour change:** conversational mode used to ignore
  `settings.showProgress: false` and always showed its counter and bar. It
  now hides them.

- **The `spread` layout.** `<FormRenderer layout="spread">`: dense data
  entry on one wide screen. Sections sit on the page, separated by a rule,
  instead of in cards (`shell: "page"`); fields without layout hints fill
  rows in equal columns, as many as the form's width allows (1 below 600px,
  2 from 600px, 3 from 1000px, 4 from 1400px, measured on the form itself),
  while wide types (long text, uploads, address, matrix…) and display
  blocks (headers, info blocks, images, video, screens…) take a full row
  (`placement: "auto"`); every field fills its column; at most 1920px
  wide; no progress; compact section titles; the buttons in a sticky bar.
- **Section cards have a hairline border** (`border-border`, the theme's
  border colour) on all four sides, so a card shows on a page the same
  colour as the card. A deliberate change from 1.x; the frozen card
  baseline was re-recorded for it (owner, 2026-12-12).
- **One `messages` on `<Form>` translates everything** (acceptance rerun
  T4): it now also gives the engine its validation keys (`required`, `min`…),
  which never collide with the renderer's dotted keys, so a German form no
  longer says "This field is required". A translation function receives
  both kinds of key. With `useEngine` + `<FormRenderer>`, the engine's
  messages still go to `useEngine`.
- **Agent reruns: T1 and T4 now complete clean** (5 and 15 minutes). Docs:
  the review step linked from multi-step forms, Vite's 500 kB chunk warning
  explained, the Navigation slot's props as a table, a note that untranslated
  keys stay English.
- **The stylesheet import typechecks**: `@squaredr/fieldcraft/react/styles.css`
  ships a declaration, so strict setups (`noUncheckedSideEffectImports`)
  accept it (acceptance agents T4, T5). The Vite acceptance app now builds
  with that setting.
- **Docs from the agent round**: the docs home (one package, `<Form>`,
  `satisfies FormEngineSchema`, 21 rule types, not 25), a new Compiled forms
  page (the content endpoint and its pack format), Custom field types
  rewritten for 2.0, drafts and server validation corrected, a full address
  and phone example, which engine options `<Form>` takes, the webhook
  signature check, adapter install notes, and a table of all 129 message keys
  generated from source and checked by a test. Submission pages added to the
  docs navigation (they were missing).
- **Every 2.0 docs page updated** (2026-12-13): display modes, multi-step
  forms, validation, field types, computed fields, telemetry, hooks, theming,
  project structure and the first-form tutorial rewritten for 2.0, with new
  Flow maps and Step URLs pages. Settings that nothing reads
  (`progressStyle`, `navigation.showSectionList`, `navigation.allowSkip`) are
  marked as such, and the address field lists only the keys it uses.
  Conditional logic lists all 25 operators, and its compound example used
  `combine: 'and'`, which the schema check rejects: it is `'AND'` / `'OR'`. A
  test now runs every complete schema example in the docs through the schema
  check.
- **Drafts resume after a reload** (owner, 2026-12-13, after acceptance
  agent T2). In a browser with drafts allowed, the engine keeps one session
  id per form (`fc_session__<form id>`, forgotten after a successful
  submit), saves the draft a second after the last change (or on
  `autoSaveIntervalMs` when set), and never overwrites a draft it found
  until that draft is resumed or discarded (autosave used to replace it with
  the empty form while the Resume prompt showed). A `sessionToken` you pass
  is used as is. The renderer's new `resumeDraft="auto"` resumes without
  asking; the default still asks.
- **Webhook headers renamed** (owner, 2026-12-13): `X-FieldCraft-Signature`
  (`sha256=<hex>`), `X-FieldCraft-Event`, `X-FieldCraft-Timestamp`; they
  were `X-FormEngine-*`, and the docs named neither correctly.
- **Fixes from the first agent round** (six tasks, six agents working only
  from the tarball and the docs; reports in `acceptance/findings/`):
  - **Fixed: Submit after an Edit round trip on the review step sent only
    the edited step's answers** (the review showed them all). The review now
    returns the engine to the end of the path before it opens.
  - **Fixed: the error summary's heading was fixed English.** New messages
    `errors.headingOne` / `errors.headingMany` (`{count}`).
  - **`/react` re-exports `FormEngineSchema`, `FormEngineTheme`,
    `FormResponse`, `FormState`**, which the docs imported from there. A test
    now checks every name any docs-v2 page imports from `/react`.
- **Consumer acceptance kit** (`acceptance/`, 2026-12-13): the packed
  tarball installed with plain npm into a Node app, a Vite + React app and a
  Next.js app outside the monorepo, with browser checks; plus a kit
  (`run.mjs --kit`) for new-developer tests by agents or other models. It
  found, and these are fixed:
  - **`npm install` failed** for everyone: the optional peer ranges
    excluded current `postgres` 4, `drizzle-orm` 0.45 and `cuid2` 3. Now
    `postgres ^3.4 || ^4`, `drizzle-orm >=0.35 <1`, `cuid2 ^2.2 || ^3`,
    tested against the latest of each.
  - **`useField` could not be used in a field passed through `components`**
    (no engine there, none at all with `<Form schema>`). `useField(id)` now
    takes the form's engine; `useField(engine, id)` still works anywhere.
  - **`<Form>` had no `telemetry` prop**, so a server-rendered one-liner
    could not turn it off. It has now.
  - **`FormDialog` left focus on the dialog** when fields were still loading.
    It moves to the first field when it arrives, unless focus has moved.
  - **The docs' server-rendering advice did not work** in Next.js server
    components (`/react` is client-only). README and docs now show the
    working pattern: preload in the client component and wait with `use()`.
  - `check-dist` now also budgets the engine as an app bundles it (full
    34.3 KB gz with zod, lean 24.8), which nothing measured before.
- **README covers 2.0** (release hygiene, 2026-12-13): every subpath,
  layouts and the review step, the levels of customisation, loading,
  reference data and the address lookup, adapters, templates, and the
  address data credit. Tests check that every name it imports exists at that
  subpath, that it names every layout preset, and that its counts are the
  registry's.
- **Lint and format clean** (release hygiene, 2026-12-13): ESLint and
  Prettier pass across the package and the `/react` source. The copied
  adapters were split into smaller functions with no change in behaviour:
  the Supabase schema adapter gained tests first (7, against a stand-in
  client), the Postgres draft adapter is covered by the stand-in database
  tests. Schemas and reference data may hold long strings (descriptions,
  postcode patterns); code still fits in 100 columns. Fixed: an unthemed
  form gave the theme context a new value on every render.
- **The step counter follows the respondent's path** (open since
  2026-12-12). New `stepNumber` / `stepCount` in the state: the position on
  the footprint, out of that plus the steps the current answers lead to
  (jump rules and visibility applied). `progressPercent` (stepped) and
  `questionProgressPercent` (conversational) follow them, and so do the
  renderer's counter, progress bar, `useFormProgress` and
  `useSectionProgress` (which gains both fields). Before, a jump past a
  section showed "3 of 3" and 100% on the second step. The index fields keep
  their meaning (navigation uses them).
- **Fixed: info blocks announced as alerts.** Warning and error variants had
  `role="alert"`; every variant is `role="note"`.
- **Arrow keys in the built-in radio groups.** NPS, opinion scale and
  yes/no (radio style) follow the ARIA radio group pattern: one Tab stop
  (the chosen option, else the first), arrows move and choose with wrapping,
  Home / End (`utils/radio-keys.ts`).
- **Removed dead `--fe-*` fallbacks** from the shared theme tokens
  (`tooling/tailwind-config/theme.css`): nothing set them, so each default
  is now written directly. Same values, 1.x and 2.0.
- **`useField(engine, id)`** (owner, 2026-12-13: the headless level of
  "own every part"). One hook gives a hand-built field its value and
  `setValue`, errors (shown once changed or left) and notices, visibility,
  required / disabled / readonly, options, text with `{{field}}` filled in,
  and `labelProps` / `inputProps` / `groupProps` / `helpProps` /
  `errorProps` with the built-in fields' ids, so a custom control is
  labelled, described and marked invalid the same way. Redraws only when
  that field changes. Docs: `react/hooks.md#usefield`.
- **Templates moved into the package: `@squaredr/fieldcraft/templates`**
  (owner, 2026-12-13). The 16 schemas in 5 categories, unchanged; their
  104 tests pass on the 2.0 engine, and a new renderer test draws each one
  in classic, stepped and conversational mode with no field crashing or
  unsupported (48 cases). The engine's own tests now use this copy instead
  of the 1.x templates package. Docs: the package tables on the home,
  installation and project-structure pages list the subpaths (no KB
  figures).
- **Adapters moved into the package** (owner, 2026-12-13: everything ships
  in 2.0). Postgres, Supabase and webhook adapters, each its own subpath
  (`/adapters/postgres`, `/adapters/supabase`, `/adapters/webhook`), so an
  app installs and bundles only its own database client; there is no
  `/adapters` barrel, which would need every client installed; the clients are optional peers. `check-dist` proves the
  engine entries reach no database client and each adapter only its own
  (one mutation, caught). The 1.x package moved to `packages/adapters-old`,
  published unchanged; no console banner on import in 2.0.
  - **Database drafts keep the path.** Both draft adapters store and load
    `footprint` / `footprint_index` (two new nullable columns; old rows
    load). Needs `alter table ... add column footprint json, add column
footprint_index integer`.
  - **Fixed: the Postgres adapters ignored `table`** (1.x too): responses
    and drafts always went to the default tables. `responsesTable(name)` /
    `draftsTable(name)` build them; `responses` / `drafts` (and the
    factories) are now exported for Drizzle migrations, which 1.x never
    exported.
- **The address field follows the country** (owner, 2026-12-13). Street
  lines, then one row of postcode, city, state and country: four across on
  desktop, two on tablets (960px and narrower), one on phones (640px); by
  the screen, or a container named `fc-viewport` in a preview. Each part has
  a visible label. The country is the searchable picker and stores its code
  (1.x stored the typed text). New in `/data`: `ADDRESS_FORMATS` for 252
  countries and territories (Google libaddressinput data, CC BY 4.0,
  vendored; credited in the new `NOTICE` file, which `check-dist` requires).
  Passed in (`data={{ addressFormats }}`), the parts take the country's
  names (ZIP code, PIN code, Province, Prefecture, Post town...), only the
  parts it uses, its states as a list (Latin script unless the form's locale
  is the country's language), and a postcode check with its example; a
  complete postcode picks the state offline. `addressLookup` (a renderer
  prop) asks your own service for the city; FieldCraft calls none itself,
  and a typed city is never replaced. `provider`, `apiKey` and
  `autocomplete` in the address config were never used, and still are not.
  The address skeleton shares the field's layout. `LICENSE` now ships in
  the package (it was listed in `files` but missing).
- **Reference lists moved to `@squaredr/fieldcraft/data`** (the data move;
  owner, 2026-12-11/12). `COUNTRIES` and `TIMEZONES` are no longer exported
  from the engine (4.7 KB gzipped that every app carried); import them from
  `/data` and pass them in: `<FormRenderer data={{ countries: COUNTRIES }} />`.
  Fields work without them: `country_select` lists all 244 countries named
  by the browser (`Intl.DisplayNames`, in `settings.locale` or English);
  `phone` shows its config's new `dialCode`, or is a plain phone input. With
  the list, `phone` has the searchable country picker as before. Any list of
  the same shape works (rename, translate, shorten). `useReferenceData()`
  for your own fields; `ReferenceData` and `CountryData` types. The
  duplicate re-exports in `/react` and `/react/fields` are gone.
- **The renderer's optional pieces load on demand** (size pass; owner,
  2026-12-13). The stepper rail, split panel, chapter header, review step,
  conversational renderer and the skeleton shapes load with the fields, in
  the same batch, and only when a form uses them; nothing is drawn until a
  form's frame is in, so a skeleton never shows outside it.
  `preloadFields(schema, { layout })` also loads the layout's pieces;
  `"all"` loads them all. Measured: an app's first download went from
  31.4 to 28.5 KB gzipped (the layouts L1-L6 had grown it from 18.7);
  budgets re-anchored to the measurement (initial 30, contact form 34,
  styles 14). `tailwind-merge` (6.4 KB of it) stays, so `className`
  overrides keep replacing our classes as in 1.x.
- **`card` pins its buttons to the bottom on phones** (`navigation:
"responsive"`; owner, 2026-12-13). Wider screens draw exactly as 1.x;
  `navigation: "inline"` keeps 1.x on phones too. Card baseline re-recorded:
  the only change is the two phone classes.
- **Review step (`settings.review`, L6).** With `review: true`, the last
  step's button opens a review of every answer, grouped by section (hidden
  and display fields left out), each section with Edit; Submit only from
  there. Invalid answers block it and show on their step. Edit goes to the
  section through `goToStep`, and its button then returns to the review.
  All three display modes; in the stepper every step shows done meanwhile.
  `Review` slot (the summary; `onEdit`), `useReviewSections` /
  `reviewSections`, `review.*` messages, `reviewing` on the `Stepper`
  slot's props.
- **`dialog` layout and `FormDialog` (L6).** `layout="dialog"` fits a form
  into any modal or panel of fixed height: it fills the container and
  scrolls inside it, with the header and buttons stuck to the container's
  top and foot (not the screen). `<FormDialog open onOpenChange title side>`
  is a ready modal (`side="center"`) or right drawer (`side="right"`) on
  Radix Dialog: focus kept inside, Escape and a close button, focus on the
  first field, and `container` for themes scoped to part of a page.
  `dialog.close` message; `--fc-dialog-width/-height`, `--fc-drawer-width`.
- **`embed` layout (L6).** No frame of its own for a form inside another
  page: no card, no progress, and sections render as plain blocks rather
  than labelled regions, so the form adds no landmarks to the host page.
- **`stepper` layout (L5).** A rail of steps down the left with their
  status from the respondent's path: done (tick), current, upcoming, and
  skipped (reached once, then left behind by a changed answer; dimmed,
  marked Skipped). A step is a button only when the engine allows going
  there (`goToStep`). On a phone the rail is a strip, "Step 2 of 4 ·
  Title", that opens the list; buttons pinned to the bottom. Conversational
  lists sections; classic shows links. `useStepList`, a `Stepper` slot,
  `stepper.*` messages, `--fc-stepper-width` / `--fc-stepper-main-width`.
- **Loading draws the step itself.** While a step's text (lean engine) or
  a field's code loads, the real step is drawn in its real layout with
  every field as the outline of its control (input bar, one row per
  option, a row of scale points, a drop area…), known labels as text,
  and section titles and the `split` panel's missing text as shapes.
  Shimmer by default, shown only after 150ms. The shapes have the real
  fields' sizes, so nothing moves on arrival, and the hand-over is a
  crossfade: the step is there at once and the skeleton fades out over it
  (an inert, aria-hidden copy, removed when its fade ends). A load that
  finishes inside the delay never showed a skeleton, so the step just
  fades in (240ms). Every field type's skeleton is built from its real
  component's classes with its text masked, so it takes exactly the real
  field's space (checked in the browser for all 44 types in card and
  spread; an image without a configured height is the one exception).
  Once shown, a skeleton stays at least 400ms
  (`loading.minDuration`), so it never blinks. The skeleton reuses the real field wrapper (label line,
  required mark, help text, spacing). Back and Next are held meanwhile. Layout `loading: { animation,
delay }` (`shimmer`, `pulse`, `none`, or your own name, styled through
  `data-loading-animation`); `--fc-skeleton-color`, `--fc-reveal-duration`.
  `Loading` and `FieldSkeleton` slots, `useFormLoading`, `SkeletonField`,
  `skeletonShape`. Failures still show Retry. Replaces the single generic
  placeholder; classic mode's step now sits in a `.fc-step` like the others.
- **`split` layout (L5).** A tinted, full-height side panel with "Part x
  of y", the current section's title and description, and the journey
  (each section done / current / upcoming, a tick when done); the fields
  beside it, centred in their column. On a phone the panel becomes a strip
  on top. Layout `shell: "split"` and `aside: "both" | "intro" | "journey"
| "none"`; classic mode shows the journey as links to each section. An
  `Aside` slot (`AsideSlotProps`), the `split.journey` message, and CSS
  variables for the panel's width, tint and height. Buttons are pinned to
  the bottom on phones: new `navigation: "responsive"` (inline on wide
  screens, sticky at 768px and under), which any layout can use.
- **Answers in text: `{{field}}` (L4.4, CORE-19).** Labels, help text,
  placeholders, every text in a field's `config`, section titles and
  descriptions, and the form title can include an answer: `{{name}}`, or
  `{{name|fallback}}`. Choices show their option labels; several are joined
  with commas; hidden or unanswered fields give the fallback. Values are
  escaped for the text's format (`escapeMarkdown`, `escapeHtml`), so an
  answer can never become markup. A reference to a field the form does not
  have is a schema error. `engine.interpolate`, `formatValue` (engine
  option), `interpolate`, `textRefs`, `displayValue`; in React
  `useInterpolate`, `InterpolationProvider`, `interpolateField`. The inline
  Markdown renderer now honours backslash escapes (`\*` shows `*`).
- **Screens that ask nothing (L4.3; fixes display fields vanishing in
  conversational mode).** A display field with `step: true` is a step of
  its own in conversational mode: its own screen, on the path, counted in
  progress, never validated, with a **Continue** button (`nav.continue`).
  Welcome screens are steps unless `step: false`. Other display fields show
  above the question after them (or below the section's last question);
  before, they did not render at all. `step` on a question is a schema
  error. It survives the flow map (`sp`). `isDisplayType` and
  `isQuestionStep` exported; `navigation.ts` no longer keeps its own list.
  The welcome screen's "Start" is a message (`welcome.start`). Step frames
  carry `data-kind`; `useStepTransition` and the `StepTransition` slot get
  `kind`. **Behaviour change:** conversational forms with a welcome screen
  now open on it, and `totalVisibleQuestions` counts it.
- **Step transitions (L4.2).** In stepped and conversational mode each
  step comes in animated by direction: forward from the right, back from
  the left, read from the respondent's path. Layout `motion`: `slide`
  (every preset), `fade`, `rise`, `none`, your own CSS name, or
  `{ enter, first, stagger, duration, distance }`. The step is a
  `div.fc-step` with `data-motion`, `data-direction` and `data-first`.
  Reduced motion turns ours into a fade. Only the incoming step animates,
  and no transform outlives it. `useStepTransition`, `useReducedMotion`
  and a `StepTransition` slot (for animation libraries and exit
  animations). The card baseline gains the `.fc-step` wrapper.
- **`slots`: replace the UI around the fields.** `<FormRenderer slots>`
  takes `Header`, `Navigation`, `ChoiceKey` and `Notice` components; each
  gets the state and actions the built-in one uses (`HeaderSlotProps`,
  `NavigationSlotProps`, `ChoiceKeySlotProps`, `NoticeSlotProps`).
  `Navigation` works in every display mode and submits through the form
  with a `type="submit"` button. `useSlots` and `SlotsProvider` exported.
  `useStepNavigation` in classic mode reports `isLast: true`.
- **Hooks for your own header and buttons**: `useStepProgress` (questions
  or sections, by display mode; `null` in classic), `useChapters` (every
  section marked done / current / upcoming) and `useStepNavigation` (back,
  next, `isLast`, `isSubmitting`, by display mode). The built-in pinned and
  chapter headers use the same functions.
- **Settings instead of constants.** `autoAdvance` takes `{ delay, types }`
  (`defaultAutoAdvanceTypes` exported to extend). Layout `keys` takes
  `"letters"`, `"numbers"` or your own list; `useChoiceKeys`, `choiceKey`
  and `choiceIndex` are exported (`useLetterKeys` became `useChoiceKeys`).
  The layouts' sizes are CSS variables: `--fc-header-space`,
  `--fc-footer-space`, `--fc-focus-offset`, `--fc-focus-button-grow`.
- **New subpath `@squaredr/fieldcraft/react/messages`**: `defaultMessages`,
  `fieldMessages` and `useMessages` moved here from the main entry, so a
  form downloads its fields' text with its fields. `coreMessages` (the
  renderer's own text) stays on the main entry.
- **Explicit layout settings win.** A layout object is drawn as set even
  when it does not suit the display mode (a dev warning notes it); only a
  preset named by string is corrected to `card`. `keys: "letters"` set
  explicitly works in stepped and classic too: a letter goes to the
  lettered question with focus, or the only one on screen. The letter-key
  handler moved from `ConversationalRenderer` to the form.
- **Validation messages for the whole form: `createEngine(schema, { messages })`.**
  Some keys (`{ required: "Pflichtfeld", minLength: "Mindestens {min}
Zeichen" }`, with placeholders, or a function per key) or one function
  for a translation library. A rule's own `message` still wins. Covers all
  21 rule types plus `dateAfter`/`dateBefore`, the matrix and
  `minSelections` messages (24 keys, `defaultValidationMessages`).
  `formatMessage` is exported, and the React package uses the same one.
  `ValidatorRegistry` gains an optional `message(key, vars)`;
  `createValidatorRegistry` takes `messages` as a third argument.
- **`messages`: every string the renderer shows can be changed or
  translated.** `<FormRenderer messages>` takes some keys
  (`{ "nav.next": "Weiter" }`, with `{name}` placeholders, or a function
  per key for plurals) or one function `(key, vars) => string | undefined`
  for a translation library. Order: the schema's own text, then the
  `*Label` props, then `messages`, then English. `useMessages()` and
  `MessagesProvider` give custom fields and slots the same text;
  `defaultMessages` lists every key. Covers navigation, progress, status,
  draft, error and field text (88 keys); a test fails if English is
  hard-coded in a component again.
- **`focus` layout (L4)**: one question at a time, its label large, in the
  middle of the screen. The pinned header carries a Back button and the
  chapter, "Part 2 of 4 · Section", over a bar with one segment per section;
  Back leaves the footer, which holds the one main button (full width on a
  phone). Choices are lettered A, B, C, and those keys pick them. Suits
  conversational mode; stepped works too (no letter keys, since several
  questions share the screen); classic falls back to `card` with a dev
  warning. New layout values: `shell: "focus"`, `header: "chapters"`,
  `keys: "none" | "letters"`. `NavigationButtons` and
  `ConversationalRenderer` take `hidePrev`.
- **`app-shell` layout (L3)**: a header pinned to the top with the form
  title, "Step x of y" and the progress bar; the form scrolls beneath it;
  Back and Next pinned to the bottom; a centred 40rem column with both bars
  spanning the screen. Works in every display mode (classic shows the title
  alone). New layout setting `header: "none" | "pinned"`; `ProgressBar` takes
  `showCount` to hide its "2 / 4". The sticky footer's buttons now line up
  with the form's column when the layout sets `maxWidth`.
- **`navigation: "sticky"`** pins Back / Next / Submit in a full-width
  bar to the bottom of the screen (`position: fixed`), raised with a
  shadow and clear of the phone's safe area, in every display mode. The
  form leaves room at its end so the last fields scroll above the bar, and
  a field scrolled into view by focus stops above it. Inside a container
  with `transform` or `contain: layout` the bar pins to that container.
  In conversational mode it does not fit, so the form is drawn as `card`
  and a development warning says so once.
- **Section presentation.** `layout.sections` (`full` / `compact` /
  `hidden`) sets how sections show their title and description, and
  `section.presentation` in the schema overrides it for one section. A
  hidden title stays in the page for screen readers, so the section keeps
  its name. Presentation is content: it travels in the content pack (`p`),
  the engine never reads it, and `validateContent` rejects unknown values.

- **Field placement: a 12-column grid per section.** A field's width comes
  from `layout.span` (1–12, new), then `layout.width` (full 12, half 6,
  third 4), then 1.x `layout.columns` (12 / N), then, under the layout's
  `placement: "auto"`, its type's natural size (short fields three to a
  row, compact ones four, wide ones a full row); otherwise a full row.
  `layout.newRow` (new) starts a row; `layout.order` (new) draws fields in
  that order, moving the DOM too so tab and reading order match the
  screen. A narrow form (under 24rem, measured on the form, not the
  screen) shows one field per row. `card` stacks as before; with no hints
  its output is unchanged apart from the field container's class.
  **Behaviour change:** in 1.x `width: "half"` made a field half as wide
  but kept it on its own row, so two "half" fields never shared one, as
  the docs said they would. They do now.

- **`layout.className` and `layout.style` are kept.** The schema parser did
  not list them, so the engine silently dropped both; neither ever
  reached the page. Also in 1.x.

- **`theme.layout` works.** In 1.x, `maxWidth` and `alignment` did nothing,
  and `progressPosition` worked only as `"none"` in stepped mode
  (`"bottom"` was ignored, and conversational ignored it entirely). All
  three now apply, as layout values: a preset, then the theme, then an
  explicit `layout` prop. `sectionLayout` already worked and is unchanged.
  Themes that set a width, like the site's demo themes, will now get it.
- **A README for the package**, covering install (with the optional peers), the
  one-liner, holding the engine, the step in the URL, lean loading, engine-only
  use and telemetry. A test keeps it honest: its example schema must validate,
  run and compile, every `/react` name it imports must exist, and its field
  counts must match the registry.

- **Stepped mode records its path.** `state.footprint` now holds section
  ids in stepped mode, which is also the default when no display mode is
  set. It used to be empty there; classic mode still has no steps and
  stays empty. Back retraces the path, skipping sections that are now
  hidden, and an earlier answer that changes the route cuts the path where
  it no longer leads. `jumpTo` moves along the path if the section is on
  it, and branches otherwise. `resetForm` returns to the first section. A
  restored draft starts the path at the section it resumes on.

### Removed

- **`Calendar` and `CalendarDayButton` are no longer exported** from
  `/react/fields`. They wrap the bundled `react-day-picker`, so their props
  could not be typed without it; use `react-day-picker` directly. The date
  fields still use them.
- **The 1.x `/testing` and `/validators` subpaths** are not in 2.0.
  `createValidatorRegistry` comes from the package root.

- **`FormEngineSchemaError.issues` are no longer zod objects.** Each is a
  plain `{ path, message, code }` (exported type `SchemaIssue`), so a future
  zod upgrade cannot change them. Default messages are zod 4's wording.

- **The field-split deprecation notices and exports.** The split was
  cancelled (2026-11-25), and every field type stays. 1.x still warned, in
  development, that 19 field types would be removed on 2027-07-01; 2.0 no
  longer does. `DEPRECATED_FIELD_TYPES`, `REPLACED_FIELD_TYPES` and
  `DEPRECATION_REMOVAL_DATE` are gone from `/react`. The warning for a field
  type with no component remains, and now points at the 2.0 API
  (`@squaredr/fieldcraft/react`, `<FormRenderer engine components>`).

- **The console banner on import.** 1.x printed a styled banner (version,
  "41 field components", links) on every development import of the React
  package, and the field count was wrong. `/react` now prints nothing when
  imported. The engine's one-time telemetry notice is unchanged: it is a
  disclosure about default-on data collection, shown on a developer's
  machine, not a banner.

### Fixed

- **A submission sent twice is stored once.** Each `FormResponse` carries a
  `responseId`, the same when the submission is sent again (an adapter's
  retry, or Submit pressed again after a failure with the same answers). The
  HTTP and webhook adapters send it as `Idempotency-Key`; the Postgres adapter
  uses it as the row's `id` and ignores a duplicate; the Supabase adapter
  writes it to a unique `response_id` column (add it: see the migration
  guide). The webhook adapter no longer retries 4xx answers other than 408 and
  429, and both HTTP adapters now retry 408 and 429.

- **Types check with `skipLibCheck: false`.** The `/react/fields`
  declarations imported types from libraries bundled into the package (clsx,
  class-variance-authority, react-day-picker), which users do not install.
  `cn` and the variant props of `Button`, `Badge`, `Alert` and `Toggle` now
  have their own types, and the build fails if a declaration imports a
  package that is not a dependency or a peer.

- **Telemetry reports the version actually installed.** `coreVersion` was a
  hardcoded `1.12.0`, so every 2.0 event claimed to come from 1.x. It is now
  set from `package.json` at build time, and the build fails if it is not.

- **A conversational form no longer pulls the page to itself on load.** Its
  opening question took focus on mount, and the browser scrolled to it, so a
  form further down a page jumped the visitor there. The opening question is
  now focused only when the form is on screen, and without scrolling; focus
  still follows the respondent from question to question.
- **The split panel and the stepper rail stay in view.** On a step taller
  than the screen, the whole side scrolled away with the fields. The split
  panel's content and the stepper's steps are now sticky beside a long step;
  on phones, where each becomes a strip, nothing changes.
- **Two forms on one page no longer share DOM ids.** Field ids were the
  question ids, so a page with two forms asking for `email` had two
  `id="email"` elements, and the second form's label pointed at the first
  form's field (clicks and screen readers went to the wrong form). Each form
  now prefixes its ids (labels, help, errors, options, section titles,
  `useField` props); `field.id` stays the question id. `fieldDomId(field)` is
  exported from `/react/fields` for a custom field's own ids. Breaking for
  CSS or scripts that select `#questionId`: the migration guide says what to
  use instead.
- **The stylesheet styles the form, not the page.** `react/styles.css` shipped
  Tailwind's page reset (`margin: 0` on every element, the `html` font,
  `body` colours) and the default colour variables on `:root`, so importing
  it restyled the host app and overwrote its own variables. The reset now
  applies inside the form only (`.fc-root` and `.fc-dialog`), the defaults
  are `@property` registrations that never override a host's values, and
  reduced motion stops only the form's animations. The build fails if the
  stylesheet ever styles the page again.
- **`theme.colors.text` is the form's own text colour.** Text that sets no
  colour of its own (labels, option text) inherited the host page's, so a
  dark theme on a light page drew dark text on dark surfaces and the labels
  disappeared. The form root now takes the theme's text colour; a theme
  without one still inherits the page's, as before.
- **`settings.submitButton.label` names the Submit button in every display
  mode.** Classic and conversational mode ignored it and showed "Submit"; only
  stepped mode and the review step read it. A `submitLabel` prop still wins.
  (Found building the 2.0 homepage.) `submitButton.loadingLabel` and
  `successLabel` are still not read: the docs now say so.
- **Schema keys the check did not list were dropped before the engine saw
  them.** `validateSchema` returned a parsed copy, which removed every key
  it did not know, so `readonly`, `validateOn`, `ariaLabel`,
  `ariaDescription`, the form's `metadata` (merged into responses),
  `tags`, `createdAt`, `updatedAt`, `settings.serverUrl` and any unlisted
  `config` key were silently ignored. It now returns the schema as written
  once it passes. A test checks the round trip.

- `applyIf` and `severity` on validation rules never worked: the schema
  check dropped both keys before the engine saw them, and the runner did
  not read them. A rule with `applyIf` now runs only while its condition
  is true. A rule with `severity: "warning"` or `"info"` no longer blocks
  Next or Submit; its message goes to the new `state.notices[fieldId]`
  (`{ message, severity }[]`), and `FormRenderer` shows it under the field
  once touched. Async rules follow both: no request while `applyIf` is
  false, and an async warning becomes a notice after blur and never
  blocks the submit gate.

- Seven validation rules were in the `ValidationRule` type and implemented,
  but the schema check at `createEngine` rejected them, so a schema
  TypeScript accepted could not load: `integer`, `positiveNumber`,
  `alphanumeric`, `noSpecialChars`, `minItems`, `maxItems` and
  `compareToField` (CORE-12). All 21 now load, run, and travel through the
  flow map with their own codes. `compareToField` must name a field in the
  form, checked at load like `showIf`.

- A condition on a question nobody had answered yet logged "Condition
  references unknown field" in development. Logic reads `activeValues`,
  which leaves unanswered questions out, so every `showIf` on an open
  question warned. The runtime warning is removed: a field that really
  does not exist is still rejected when the engine is created.

- Restoring a conversational draft left `currentQuestionId` on the first
  question while `currentSectionId` moved to the saved section. The
  question now matches the section.

- In stepped mode, Back could return to a section on a branch the
  respondent had abandoned, because it used the de-duplicated
  `visitedSectionIds`. It now follows the path actually taken.

- **Answers the respondent took back are no longer submitted.** If they
  answered "Do you have a car? Yes", named a model, then went back and
  changed to "No", the response still carried the model. Now the response
  carries only answers on the final path: visible questions, in the
  sections (stepped) or questions (conversational) the respondent's path
  went through, so a whole section left behind by a jump rule is dropped
  too. Scores and `totalScore` follow. Nothing is deleted while the form is
  open: changing back restores the answers, and drafts keep them. Values
  that belong to no question (extra prefill keys) pass through unchanged.
  Also in 1.x. Owner decision, 2026-12-12.

- **A hidden answer counts as unanswered for all logic.** After "Car? No",
  a question shown only when a car model was given stayed on screen, a
  section shown for that model stayed in the form, a requirement that
  depended on it still applied, and a total still added the hidden car's
  cost. Conditions, required / disabled / read-only rules, jump rules,
  validation, calculations and scores now read the answers the respondent
  can see; hiding one answer hides what depended on it. Answers are still
  stored, so changing back restores the whole branch. New
  `FormState.activeValues` holds the visible answers; `values` keeps
  everything entered. Settling dependent conditions costs about 0.3 ms per
  edit on a 300-question chain; conditions that hide each other in a loop
  stop after a bounded number of rounds. Also in 1.x.

- **A failed submit hid the errors on fields the respondent never
  touched.** The summary at the top listed them, but the fields
  themselves showed no message and no `aria-invalid`, so a screen reader
  moving through the form heard nothing wrong. A submit attempt now marks
  every visible input touched, as a blocked `nextSection` already did for
  its section. Affects the last step in every mode; also present in 1.x.

- **Accessibility (`/react`), found by a new check that renders all 34
  input types** and asserts that every label points at a real control,
  that the label names something a respondent can reach, and that help and
  errors are linked to it (`__tests__/v2/aria-every-field.test.tsx`):
  - `boolean` (the default yes/no style) emitted a `<label for>` with no
    target, and its group carried the raw label text without help, error
    or required state. Its toggle and checkbox styles had no help or error
    links.
  - `slider` put its name and states on the outer element, not on the
    thumb that takes focus, so the focused control had no name.
  - `legal_name` emitted a `<label for>` with no target, and its four
    inputs had no group carrying the field's name.
  - `consent` had no help or error links on its checkbox.

- **One phone field (`/react`).** `phone` and `phone_international` are one
  field: the country's flag and dial code sit inside it; `country` sets
  where it starts, `lockCountry: true` fixes it, otherwise the prefix opens
  the searchable country list, and picking a country re-prefixes the
  number; `priorityCountries` as before. `phone_international` is now an
  alias of `phone` (its `defaultCountry` means `country`), so its schemas
  still load. **Value change:** `phone_international` stored
  `{ countryCode, number }`; it now stores one string with the dial code,
  `"+44 7700 900123"`, as `phone` does. Old object values (drafts,
  prefill) are still read.
- **Field placement polish under `spread` (`/react`).** Legal name spans
  three responsive columns; a date range takes one, so date, time and
  range share a row. New `layout.choices` (`vertical` in `card`, as 1.x;
  `horizontal` in `spread`): choice fields lay their options out in rows
  that wrap, unless their own `config.layout` says otherwise.

- **Labels beside fields, and compact density (`/react`).**
  `layout.labels: "side"` puts each label in its own column, with the input,
  help and error beside it, for one-column admin forms; when the form is
  narrower than about 34rem the labels go back on top. `layout.density:
"compact"` tightens the space between fields. `spread` is compact by
  default. Each field's wrapper and label now carry `data-slot="field"` and
  `data-slot="field-label"` (the label's was `"label"`), the first of the
  parts the customisation work will build on.

- **Field components load on demand (`/react`, REACT-17).** Every app used
  to download all 44 field components, and with them the date libraries
  (`date-fns`, `react-day-picker`: 43% of `/react`), whatever its forms
  contained. Now the renderer loads only the field types a form names, in
  one batch, before it draws (a fixed-size placeholder meanwhile, Retry on
  failure); types already loaded render at once. Measured by bundling a
  small app the way an app's bundler does: before any field 18.7 KB gzipped,
  a three-field contact form 22.2 KB (previously about 90 to 100 KB either
  way), and the largest field (date range, with the date libraries) 33.1 KB,
  only when used. `preloadFields(schema | types | "all")` loads ahead of
  time, for server rendering or to warm a form. Components passed through
  `components` are never fetched. The build now checks these three numbers
  against budgets instead of the size of one file.
- **Field components moved to `@squaredr/fieldcraft/react/fields`.** The
  field components, `defaultRegistry`, the UI parts (`Button`, `Input`,
  `Calendar`…), `FieldWrapper`, `fieldAria` and `FormattedText` are no
  longer exported from `/react`: exporting them there kept every field in
  every app's initial download. The new entry is tree-shakeable, so
  importing one component costs that component.

- **Prefixes inside URL and phone fields (`/react`).** A `url` field shows
  `https://` inside its border and stores it with what was typed (`acme.com`
  becomes `https://acme.com`, so the `url` rule passes); an address typed
  with its own scheme is stored as it is, and the prefix shows that scheme.
  `config.prefix` changes it, `false` turns it off. A `phone` field with
  `config.country` (for example `"GB"`) shows the country's flag and dial
  code and stores the code with the number (`+44 7700 900123`); a number
  typed with its own `+` code is stored as typed; without a country the
  field is plain, as before. Clearing stores an empty value, never a bare
  prefix. The prefix is announced with the field (`aria-describedby`); the
  flag is hidden from screen readers. New `UrlConfig` and `PhoneConfig`
  types; a reusable `InputGroup` part.

- **Country is a searchable combobox (`/react`).** With about 250
  countries, a plain select meant scrolling or typing letters blind. Now the
  field opens a search box: typing filters (names starting with the text
  first, then names with a word starting with it, then the rest; an exact
  code such as "GB" also matches), arrow keys move, Enter picks, Escape
  closes and returns focus. It follows the ARIA combobox pattern, so a
  screen reader announces the active option. The combobox is a reusable
  part (`components/ui/combobox.tsx`). Priority and excluded countries work
  as before.

- **Dropdowns and popovers follow the theme (`/react`).** They rendered at
  the end of `<body>`, outside the element that carries the theme's colour
  variables, so on a dark theme they still opened light. They now render
  inside the themed form. Select lists also open below their field, capped
  at 18rem with a scroll, instead of growing to the height of the page (the
  country list has about 250 entries).

- **`theme.colors.inputBackground` works (`/react`).** It was emitted as
  `--input-background` and read by nothing: text inputs, textareas and
  select triggers were hard-coded transparent, so on a patterned or
  coloured page the background showed through them. They now use it,
  falling back to transparent, so forms without it look as before.

- **Warning and success colours follow the theme (`/react`).** The
  `info_block` warning and success variants and the completion screen's
  check used fixed light colours (`bg-yellow-50`, `bg-green-50`,
  `text-green-500`), so on a dark theme the blocks stayed pale behind
  light text, and `theme.colors.warning` / `.success` changed nothing.
  They are now theme colours (`--warning`, `--success`, with defaults in
  the stylesheet) that `theme.colors` sets, like `error`. A test fails if
  any component uses a fixed palette colour again.

- **A field shows every error it has (`/react`).** Only the first failing
  rule was shown, so a respondent fixed one problem and then met the next.
  All are listed now.
