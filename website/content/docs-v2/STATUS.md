---
title: Docs status
description: Which 2.0 pages are written, and what each one still needs. Preview only; deleted at release.
---

# docs-v2 — status

The 2.0 documentation, written while 2.0 is built. **Not published:** the
live docs in `content/docs` describe 1.x and stay accurate to 1.x. These pages
can be read in development only, at `/docs-v2` (run the website's dev
server): a production build makes those routes 404 and generates none of
them (`lib/docs-preview.ts`, workspace Rule 9). In the preview, links to
`/docs/...` are rewritten to stay inside it; the files keep their final
`/docs` links. The sidebar is `components/docs/docs-nav-v2.ts`; a test keeps
it in step with these files.

**At release:** register this folder as the `docs` collection (served at
`/docs`), move 1.x to `/docs/v1` with a version switcher, and delete this
file.

**Rule:** every 2.0 change updates its page here in the same task, and this
table.

Created 2026-12-12 as a copy of the 1.x docs. Package names were changed
mechanically: `@squaredr/fieldcraft-core` → `@squaredr/fieldcraft`,
`@squaredr/fieldcraft-react` → `@squaredr/fieldcraft/react`, install lines
add the optional peers. `-adapters` and `-templates` were folded into the
package on 2026-12-13 (`/adapters`, `/templates`). `-pro` is a separate product.

## Pages

| Page | State | What 2.0 changes |
|---|---|---|
| `index.md` | done | One package, `<Form>` with `satisfies FormEngineSchema`, 21 rule types, drafts (acceptance T2, 2026-12-13) |
| `getting-started/installation.md` | done | One package, optional peers, stylesheet import, engine-only install, `/lean` |
| `getting-started/your-first-form.md` | todo | `<Form>`, stylesheet import |
| `getting-started/project-structure.md` | todo | Package layout |
| `core-concepts/schema-anatomy.md` | done | `question.layout`: 12-column grid, `span`, `newRow`, `order`, `className` / `style` now kept |
| `core-concepts/display-modes.md` | partial | Done 2026-12-12: screens that ask nothing (`step`, L4.3). Todo: path (footprint), `goToStep` |
| `core-concepts/multi-step-forms.md` | todo | Back retraces the path, deep links, `showProgress: false` in conversational |
| `core-concepts/validation.md` | partial | Done 2026-12-12: 21 rule types (CORE-12), `compareToField` example, `applyIf` and `severity` (notices); engine `messages` for every rule (C1b). Todo: every error shown; a failed submit shows errors on untouched fields |
| `core-concepts/field-types.md` | todo | No deprecation notices; counts from source. Phone and country rows updated for the data move 2026-12-13 (244 countries, not 249) |
| `core-concepts/computed-fields.md` | renamed | Check examples |
| `core-concepts/conditional-logic.md` | partly done | Hidden answers count as unanswered (done); examples still to check |
| `core-concepts/telemetry.md` | renamed | Check examples |
| `react/form-renderer.md` | done | `<Form>`, `useEngine` + `<FormRenderer engine>`, `layout`, lean loading; reference data (`data`, `/data`) 2026-12-13; address formats and `addressLookup` 2026-12-13 |
| `react/hooks.md` | partial | Done 2026-12-12: `useStepProgress`, `useChapters`, `useStepNavigation`, `useChoiceKeys` (control pass C4); `useField` 2026-12-13. Todo: `useEngine`, `useEngineState`, `useContentStatus`, `useStepUrl` |
| `react/theming.md` | todo | `theme.layout` all four work; warning / success colours |
| `react/custom-field-types.md` | done | Rewritten for 2.0 2026-12-13 (acceptance T4): `components` merges, `useField(id)`, FieldProps, `required` as a condition, FieldWrapper / fieldAria |
| `react/templates.md` | done | `@squaredr/fieldcraft/templates` (2026-12-13) |
| `submission/drafts-and-prefill.md` | done | Drafts resume on reload, `resumeDraft`, kept session id, server drafts need `draftStorage` (acceptance T2, 2026-12-13); prefill unchanged |
| `submission/adapters-overview.md` | done | Imports from `/adapters/*` subpaths (2026-12-13) |
| `submission/server-validation.md` | done | Imports, `telemetry: false`, template answers on the server (acceptance T3, 2026-12-13) |
| `pro/*` | renamed | Pro is separate; recheck at release |
| `migrating-from-1x.md` (was `deprecations.md`) | done | Grows with every 2.0 change |
| **new** `core-concepts/flow-map.md` | todo | `compile`, flow map / content / runtime, `createFlowEngine`, `/lean` |
| `react/layouts.md` (new) | done for L1–L4.1 | Grows with each layout. L3 app-shell and `header` added 2026-12-12; L4.1 `focus`, `header: "chapters"`, `keys` added 2026-12-12; L4.2 transitions (`motion`) 2026-12-12; L5 `split` and `aside` 2026-12-13; `stepper`, `embed`, `dialog` + `FormDialog` 2026-12-13; review step (`settings.review`) 2026-12-13: L6 complete |
| **new** `core-concepts/compiled-forms.md` | done | `compile`, flow / content / runtime, `useEngine({ flow })`, the content endpoint and its pack format, `firstStepContent` (acceptance T6, 2026-12-13) |
| **new** `core-concepts/answers-in-text.md` | done | `{{field}}`, fallbacks, what values show as, `formatValue`, escaping, the schema check, `useInterpolate` (L4.4, 2026-12-13) |
| **new** `react/loading.md` | done | The skeleton per layout and field type, 150ms delay, fade-in, `loading` setting, custom animation, `Loading` and `FieldSkeleton` slots, `useFormLoading` (2026-12-13) |
| **new** `react/slots.md` | done | `slots`: `Header`, `Navigation`, `ChoiceKey`, `Notice`; `useSlots`, `SlotsProvider`. Control pass C5, 2026-12-12. `StepTransition` added with L4.2 (2026-12-12); `Aside` with L5 (2026-12-13) |
| **new** `react/messages.md` | done | `messages` prop (keys or a function), placeholders, `useMessages`, `MessagesProvider`, `defaultMessages`. Control pass C1, 2026-12-12. Points to the engine `messages` on the validation page (C1b). Full key table generated from source, checked by a test (acceptance T4, 2026-12-13) |
| **new** `react/step-urls.md` | todo | `useStepUrl`, `goToStep` / `canGoToStep` |

States: **todo** (2.0 changes it, not written yet), **renamed** (only
package names changed so far), **done**.
