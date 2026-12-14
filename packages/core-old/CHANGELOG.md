# Changelog

All notable changes to `@squaredr/fieldcraft-core` will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.14.0] - 2026-12-14

> **The last 1.x feature release.** FieldCraft 2.0 replaces this package with
> `@squaredr/fieldcraft` (engine) and `@squaredr/fieldcraft/react` (renderer).
> 1.x is maintained until 31 December 2027: security fixes and fixes for
> serious bugs, no new features. How to move: https://fieldcraft.squaredr.tech/docs/migrating-from-1x

This release also carries 1.12.0 and 1.13.0, which were never published on
their own. **Read 1.12.0 below: telemetry is on by default on Node and edge
runtimes** (still off in browsers). Set `FIELDCRAFT_TELEMETRY_ENABLED=false` to
turn it off.


### Security

- **Telemetry no longer names custom field types.** Built-in types are still
  counted by name; a developer's own types are counted together as `custom`.

- **An answer over 10,000 characters is not tested against a schema regex**
  (pattern rules fail it, `matches` conditions are false), bounding how long a
  slow regex can take on a server checking submissions.

- **`validateSchema` refuses `__proto__`, `constructor` and `prototype` as
  section and question ids**: answers are kept in objects keyed by these ids,
  where those keys are unsafe.

- **Schema ids are encoded in `createHttpSchemaAdapter` URLs**, so an id such as
  `a/../b` cannot change which endpoint is called.

- **An oversized schema is refused before zod reads it.** zod 3 builds an
  issue for every failing array item with no cap (GHSA-mrhx-c7xc-m3w5), so a
  schema with a huge array could run a server out of memory. `validateSchema`
  now counts the values first and throws `FormEngineSchemaError` past 200,000;
  a 1,000-question form uses about 30,000.

- **Drafts never store passwords, card details, signatures, photos or files**
  (`short_text` with `inputType: "password"`, `payment`, `signature`,
  `image_capture`, `file_upload`), when drafts are on.

### Fixed

- Telemetry's `coreVersion` read `1.12.0` in this release. It is now set
  from `package.json` at build time, so it cannot drift again.

- Keys the schema check did not list were dropped before the engine saw
  them: `validateSchema` returned a parsed copy, so `readonly`,
  `validateOn`, `ariaLabel`, `ariaDescription`, the form's `metadata`
  (merged into responses), `tags`, `createdAt`, `updatedAt`,
  `settings.serverUrl` and any unlisted `config` key had no effect. The
  check now returns the schema as written once it passes.
- Seven validation rules were in the `ValidationRule` type and implemented, but
  the schema check rejected them, so a schema TypeScript accepted could not
  load: `integer`, `positiveNumber`, `alphanumeric`, `noSpecialChars`,
  `minItems`, `maxItems` and `compareToField`. All 21 now load and run;
  `compareToField` must name a field in the form.
- `applyIf` and `severity` on validation rules never worked: the schema check
  dropped both and the runner did not read them. `applyIf` now runs a rule only
  while its condition holds (sync and async rules); `severity: "warning"` or
  `"info"` no longer blocks Next or Submit, and its message goes to the new
  `state.notices`.
- A condition on a question nobody had answered yet logged "Condition
  references unknown field" in development. Removed: a field that really does
  not exist is still rejected when the engine is created.

### Added

- `FormState.notices`: `{ message, severity }[]` per field, from warning and
  info rules. `@squaredr/fieldcraft-react` 1.15.0 shows them under the field.

### Also in this release (previously unreleased)


### Added
- **The footprint.** `FormState.footprint` is the path the respondent actually took through a conversational form — question ids in order, no answers — and `FormState.footprintIndex` is where they are on it. A successful Next records the question it lands on; going back keeps the path ahead, so Next follows it again. Changing an earlier answer cuts the path after that question when the route changes, and keeps it when it does not; questions already behind the respondent are never rewritten, and answers to cut questions are kept. A deliberate backward jump revisits, so ids can repeat. Empty in stepped and classic modes.
- `TelemetryEvent` is now exported as a type — the exact shape of the usage event, for anyone reading `FIELDCRAFT_TELEMETRY_DEBUG` output or building against it. Type-only; adds nothing to the bundle.

### Fixed
- **Conversational mode now honours section jump rules.** `nextQuestion()` walked every visible question in schema order, so `onExit` rules and `default` targets were ignored and a branching form led respondents into sections they should skip. Leaving a section now resolves exactly as `nextSection()` does: first matching rule, then `default`, then the next visible section. Backward jumps and jumps that repeat the current section work. A target section with nothing to answer is passed through, and a cycle of such sections stops instead of hanging.
- Telemetry's `usesDrafts` now means "the developer chose drafts": `allowDraftSave: true`, an auto-save interval, or a draft adapter — and never when drafts are disabled. It previously counted only an explicit `allowDraftSave: true`, under-reporting forms that used auto-save or an adapter, and also read an `enableDraftSaving` key that never existed.
- **Back in conversational mode retraces the path taken.** `prevQuestion()` walked schema order, so after a jump it led into the section that was skipped. It now follows the footprint, and `canGoPrevQuestion` comes from the same path — including after a deliberate loop back to the first question, where schema order wrongly said there was nowhere to go.
- `resetForm()` in conversational mode now returns the respondent to the first question with a fresh footprint. It cleared the answers but left them on whichever question they were on.
- `canGoNextQuestion` is computed from the same resolution, so the renderer's Next/Submit choice always matches what `nextQuestion()` will do.

## [1.12.0] - 2026-10-23

### Changed
- **Telemetry is now on by default on Node and edge runtimes.** It was opt-in. It remains **off in browsers** unless explicitly enabled: `createEngine()` runs on every render, so a browser default would send an event per visitor per page load — traffic from your respondents rather than from you, and data the consumer never disclosed to them. Events now come only from builds, server-side renders and tests.
- `FIELDCRAFT_TELEMETRY_ENABLED=false` (or `0`) now disables telemetry everywhere. Previously only truthy values were read, so there was no way to express an opt-out through the environment.
- Requests are signed with a timestamp and rejected by the endpoint after five minutes. This is a noise filter, not authentication — the key ships in a public package.

### Added
- A one-off console notice on the first event, naming what is collected and how to turn it off. On by default is only reasonable if it says so.

### Fixed
- `coreVersion` in telemetry events had drifted to `1.3.14` while core shipped `1.11.0`, making version adoption — the main question telemetry exists to answer — unanswerable.

## [1.11.0] - 2026-10-13

### Added
- `SubmitErrorDetail` and `SubmitErrorKind` — detail handed to a consumer when a submission fails for a reason the respondent cannot fix. Carries `kind` (`"delivery"` or `"cancelled"`), the joined adapter messages, and the per-adapter results, so a consumer can branch without parsing strings.
- `FormState.validating` — fields with an async check in flight. While true a field is neither valid nor invalid, so a renderer can show a pending state rather than a tick or an error.
- `Question.labelFormat` and `Question.helpTextFormat` — opt into a narrow markdown subset on a question's own text. Defaults to `"plain"`, so no existing schema changes behaviour.
- `InfoBlockConfig.contentFormat` — the same, for info blocks. Their `content` was plain-only, so a block whose job is explaining something could not bold a word.

### Fixed
- **Async validators never ran.** `validateFieldAsync()` was written, unit-tested, and called from nowhere in production code — so `{ type: "async" }` validated as if the rule were absent and "is this username taken" silently passed. Now runs on blur (failing open, since an unreachable endpoint should not nag about something the respondent cannot fix) and as the submit gate (failing closed, since an unverified claim must not pass silently).
- **`submit()` had no re-entry guard.** It set `isSubmitting` but never checked it, so two fast calls ran the adapter pipeline twice and POSTed the response twice. Previously masked by the submit button's `disabled` state — a UI guard, not an engine one.
- **`touchField()` validated on the first blur only.** An early return skipped validation once a field was touched. Harmless for synchronous rules; wrong for async, where the value may have changed between blurs.
- **Navigation could advance past an open async check**, stranding the result on a field the respondent could no longer see. `nextSection()` and `nextQuestion()` now refuse while a check is in flight.
- `nextSection()` and `prevSection()` were declared `void` on the public `FormEngine` interface while the state manager always returned a boolean, so a caller could not tell a refusal from a success. Both now return `boolean`, matching `nextQuestion()` / `prevQuestion()`.

### Deprecated
- `{ type: "async" }`'s `debounceMs` option — scheduled for removal 2027-07-01. It has never had any effect, and debounce is meaningless for the two events async validation runs on. Kept until the date because the docs advertised it with a worked example.

## [1.10.2] - 2026-09-13

### Fixed
- Corrected the validator count in a dispatcher docstring.

## [1.10.1] - 2026-09-03

### Fixed
- **Performance**: calculated-field evaluation is now linear in chain depth rather than quadratic.

## [1.10.0] - 2026-08-30

### Changed
- Version alignment release across the workspace.

## [1.9.1] - 2026-08-29

### Fixed
- Transitive calculated-field resolution, draft lifecycle, and hook stability.

## [1.9.0] - 2026-08-29

### Added
- `evaluateFunction()` wired into the calculated-field pipeline.

## [1.8.2] - 2026-08-29

### Added
- Comprehensive test coverage for core and react (954 tests at the time).

## [1.8.1] - 2026-08-28

### Added
- `validateFormValues()` — standalone schema validation with no engine instance, so the same rules can run on a server.

## [1.8.0] - 2026-08-28

### Changed
- Audit fixes: config-driven validation, six field fixes, and shared data moved into core.

## [1.7.1] - 2026-08-28

### Fixed
- **Published 1.7.0 was missing `timezoneField`.** It was in the source and in the tests but absent from the tarball — an export path that was never verified against `npm pack`.

## [1.7.0] - 2026-08-28

### Added
- Predefined timezone data and a dynamic `timezoneField` for `AppointmentField`.
- Repeater aggregate functions — `SUM()`, `AVG()`, `COUNT()`, `MIN()`, `MAX()` with dot-notation sub-field references, and per-row expressions inside aggregates.

## [1.6.0] - 2026-08-22

### Removed
- Theme preset exports. Themes now auto-inherit the host page's CSS variables instead.

## [1.5.1] - 2026-08-18

### Fixed
- **Performance**: Skip question-level navigation recomputation in stepped/classic modes. `computeQuestionState()` and `getVisibleQuestions()` now only run when `displayMode` is `"conversational"`, eliminating redundant iteration on every keystroke.

## [1.5.0] - 2026-08-18

### Added
- **Question-level navigation** for conversational display mode
  - `nextQuestion()` / `prevQuestion()` engine methods with per-question validation
  - `getVisibleQuestions()` engine method returns all visible input questions across sections
  - `VisibleQuestion` type exported from core (question + sectionId + globalIndex)
  - `NavigationState` extended with question-level fields
  - `FormState` extended: `currentQuestionId`, `currentQuestionIndex`, `totalVisibleQuestions`, `questionProgressPercent`, `canGoNextQuestion`, `canGoPrevQuestion`
  - Question navigation crosses section boundaries automatically
- `"conversational"` added to `displayMode` Zod enum in schema validator
- 20 new tests for question-level navigation (getVisibleQuestions, computeQuestionState, resolveNextQuestionId, resolvePrevQuestionId, getInitialQuestionId)

### Fixed
- `isStructuralField()` now correctly identifies all 10 non-input types: `section_header`, `info_block`, `page_break`, `welcome-screen`, `thank-you-screen`, `rich-text`, `image`, `video`, `divider`, `spacer` (was only checking 3)

## [1.4.1] - 2026-08-10

### Added
- `beforeSubmit` hook in EngineOptions — runs after validation, before adapters
- `onEvent` analytics callback with `FieldCraftEvent` discriminated union
- `onValidationComplete` callback in EngineOptions
- `resetField()` and `resetForm()` engine methods
- `getFieldState()` and `getChangedFields()` engine methods
- `focusField()` for analytics timing
- `exportFormData()` utility (JSON, CSV, flat formats)
- Schema utilities: `cloneSchema`, `mergeSchemas`, `createEmptySchema`, `schemaDiff`, `migrateSchema`
- Form utilities: `flattenFormValues`, `unflattenFormValues`
- Response utilities: `validateResponse`, `formatResponseValues`, `flattenResponse`
- Analytics emitter with 10 event types
- Draft auto-save interval and schema versioning
- `readonly` field state support
- `metadata` on FormEngineSchema and EngineOptions
- `/validators` and `/testing` subpath exports

## [1.4.0] - 2026-07-28

### Added
- New validators: `integer`, `positiveNumber`, `alphanumeric`, `noSpecialChars`, `minItems`, `maxItems`
- New condition operators: `isEmpty`, `isNotEmpty`, `matchesRegex`, `dateAfter`, `dateBefore`, `arrayContains`, `arrayNotContains`, `lengthGreaterThan`, `lengthLessThan`
- Expression functions: `UPPER`, `LOWER`, `TRIM`, `LEN`, `CONCAT`, `TODAY`, `DATEDIFF`, `DATEADD`, `IF`
- `applyIf` on ValidationRule for conditional validation
- `compareToField` validator
- `validateOn` on Question type
- `severity` on ValidationRule (`error` | `warning` | `info`)
- HTTP adapter enhancements: `onRetry`, `timeout`, `transformResponse`, `healthCheck`, `invalidateCache`
- `FormAdapter` interface for custom adapter authors

## [1.3.14] - 2026-08-07

### Changed
- Released alongside the FieldCraft website, docs and blog. No engine changes.

## [1.3.13] - 2026-07-14

### Fixed
- `README.md` added to the npm `files` list, and GitHub URLs corrected in READMEs and banners.

## [1.3.12] - 2026-07-05

### Added
- 107 tests covering `prefill-resolver`, `validator-registry` and the built-in validators.

## [1.3.11] - 2026-06-26

### Added
- 42 test cases for `expression-parser.ts` in `__tests__/expression-parser.test.ts`
- Tests cover: basic arithmetic (+, -, *, /, ^), operator precedence, right-associative power, parentheses (nested, mismatched), unary minus, decimal numbers, whitespace handling, division by zero, all 6 math functions (floor, ceil, round, abs, min, max), Math.* prefix variants, function composition with arithmetic, complex formulas (BMI, compound interest), error cases (unknown function, unexpected char, invalid expression)

## [1.3.10] - 2026-06-26

### Added
- 18 test cases for `draft-manager.ts` in `__tests__/draft-manager.test.ts`
- Tests cover: save/load/clear lifecycle, TTL expiry, localStorage and server adapter modes, `"both"` storage mode, `hasDraft()`, multi-form isolation (different schemaIds and sessionTokens), SSR safety (no localStorage), data integrity through save/load cycles

## [1.3.9] - 2026-06-26

### Added
- JSDoc documentation on all 12 built-in validators in `validators/built-in.ts`
- `@description`, `@param`, `@since`, and schema usage examples on: `required`, `min`, `max`, `minLength`, `maxLength`, `pattern`, `email`, `phone`, `url`, `date`, `fileSize`, `fileType`
- JSDoc on the `runBuiltInRule` dispatcher with `@example` block
- JSDoc on the `isEmpty` helper and regex constants (`EMAIL_REGEX`, `PHONE_REGEX`)

## [1.3.8] - 2026-06-22

### Added
- JSDoc documentation on all public engine API methods in `engine/create-engine.ts`
- `@description`, `@example`, `@param`, `@returns`, `@throws`, and `@since` tags on `FormEngine`, `EngineOptions`, `ValidationResult` types
- Inline JSDoc on all 24 `FormEngine` methods (navigation, values, visibility, drafts, validation, submission, schema lookups, lifecycle)
- JSDoc on the `createEngine` factory function

## [1.3.7] - 2026-06-20

### Added
- JSDoc documentation on all 78 exported types across 9 type files (`types/schema.ts`, `types/validation.ts`, `types/conditions.ts`, `types/settings.ts`, `types/state.ts`, `types/response.ts`, `types/adapters.ts`, `types/theme.ts`, `types/question-types.ts`)
- `@description`, `@example`, `@since`, and `@param` tags on all major interfaces and type aliases
- Inline property-level JSDoc on all type members (FormEngineSchema, Question, FormState, FormSettings, etc.)

## [1.3.6] - 2026-06-16

### Fixed
- H3: Email regex now requires minimum 2 characters after last dot (TLD check) — rejects `user@example.c` while accepting `user@example.co`
- H8: Custom validator execution wrapped in try/catch — a throwing custom validator no longer crashes the form, instead produces error `"Custom validator '${name}' threw: ${message}"`

### Added
- 19 email validator test cases covering valid emails, invalid TLDs, edge cases
- 5 custom validator error-handling test cases (throws Error, string, undefined, multi-validator resilience)

## [1.3.4] - 2026-06-05

### Added
- `updateFieldCustomProps` method on FormEngine API for updating custom field properties at runtime

### Changed
- Consolidated release with React 1.2.9

## [1.3.3] - 2026-06-03

### Fixed
- Internal patch for publish alignment

## [1.3.2] - 2026-06-03

### Fixed
- Internal patch for publish alignment

## [1.3.1] - 2026-06-02

### Added
- `updateFieldCustomProps` engine method for programmatic custom property updates

## [1.3.0] - 2026-05-27

### Fixed
- M1: NaN guard in calculated fields — `isNaN()`/`!isFinite()` checks in `calculated-resolver.ts`
- M2: Silent validator skip now logs warning instead of silently ignoring unknown validators
- C4: HTTP schema adapter caching — TTL-based cache in `http-schema-adapter.ts`
- C6: HTTP submit adapter retry — exponential backoff in `http-adapter.ts`

## [1.2.1] - 2026-05-25

### Changed
- Updated Discord invite links across console banners

### Fixed
- TS2580 `process` type error in console banners
- Corrected Admin Pro URLs in Discord banners

## [1.2.0] - 2026-05-19

### Added
- 10 content/visual field types for FormBuilder support: `info_block`, `divider`, `spacer`, `section_header`, `page_break`, `welcome-screen`, `thank-you-screen`, `rich-text`, `image`, `video`

## [1.1.0] - 2026-05-16

### Added
- `SchemaAdapter` interface for loading/saving form schemas from external sources
- `HttpSchemaAdapter` — HTTP-based schema adapter with TTL caching

## [1.0.3] - 2026-05-16

### Fixed
- Internal publish alignment with workspace dependencies

## [1.0.2] - 2026-05-08

### Changed
- Bumped alongside adapters v1.0.0 publish

## [1.0.1] - 2026-04-08

### Fixed
- Workspace dependency resolution issue

## [1.0.0] - 2026-04-08

### Added
- Initial release as `@squaredr/fieldcraft-core` (renamed from FormEngine)
- Form engine with multi-section support and section navigation
- Condition evaluator with 16 operators (equals, notEquals, greaterThan, lessThan, contains, etc.)
- Expression parser with shunting-yard algorithm for calculated fields
- Validation runner with sync validation pipeline
- Built-in validators: `required`, `minLength`, `maxLength`, `min`, `max`, `pattern`, `email`
- Draft manager with localStorage persistence and TTL support
- Prefill resolver for URL params and programmatic prefill
- HTTP adapter for form submission with retry logic
- Schema validator for runtime schema structure checks
- Full TypeScript type definitions for `FormSchema`, `FieldConfig`, `SectionConfig`, `ConditionGroup`, `ValidationRule`

[1.5.0]: https://www.npmjs.com/package/@squaredr/fieldcraft-core/v/1.5.0
[1.4.1]: https://www.npmjs.com/package/@squaredr/fieldcraft-core/v/1.4.1
[1.4.0]: https://www.npmjs.com/package/@squaredr/fieldcraft-core/v/1.4.0
[1.3.11]: https://www.npmjs.com/package/@squaredr/fieldcraft-core/v/1.3.11
[1.3.10]: https://www.npmjs.com/package/@squaredr/fieldcraft-core/v/1.3.10
[1.3.9]: https://www.npmjs.com/package/@squaredr/fieldcraft-core/v/1.3.9
[1.3.8]: https://www.npmjs.com/package/@squaredr/fieldcraft-core/v/1.3.8
[1.3.7]: https://www.npmjs.com/package/@squaredr/fieldcraft-core/v/1.3.7
[1.3.6]: https://www.npmjs.com/package/@squaredr/fieldcraft-core/v/1.3.6
[1.3.4]: https://www.npmjs.com/package/@squaredr/fieldcraft-core/v/1.3.4
[1.3.3]: https://www.npmjs.com/package/@squaredr/fieldcraft-core/v/1.3.3
[1.3.2]: https://www.npmjs.com/package/@squaredr/fieldcraft-core/v/1.3.2
[1.3.1]: https://www.npmjs.com/package/@squaredr/fieldcraft-core/v/1.3.1
[1.3.0]: https://www.npmjs.com/package/@squaredr/fieldcraft-core/v/1.3.0
[1.2.1]: https://www.npmjs.com/package/@squaredr/fieldcraft-core/v/1.2.1
[1.2.0]: https://www.npmjs.com/package/@squaredr/fieldcraft-core/v/1.2.0
[1.1.0]: https://www.npmjs.com/package/@squaredr/fieldcraft-core/v/1.1.0
[1.0.3]: https://www.npmjs.com/package/@squaredr/fieldcraft-core/v/1.0.3
[1.0.2]: https://www.npmjs.com/package/@squaredr/fieldcraft-core/v/1.0.2
[1.0.1]: https://www.npmjs.com/package/@squaredr/fieldcraft-core/v/1.0.1
[1.0.0]: https://www.npmjs.com/package/@squaredr/fieldcraft-core/v/1.0.0
