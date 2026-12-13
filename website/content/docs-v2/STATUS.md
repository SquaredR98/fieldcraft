---
title: Docs status
description: Which 2.0 pages are written, and what each one still needs. Preview only; deleted at release.
---

# docs-v2 — status

The 2.0 documentation, written while 2.0 is built. **Not published yet.**
One switch, `docsV2Live` in `lib/docs-versions.ts`, decides what `/docs` serves:

- **Production, until 2.0 is on npm:** `/docs` is 1.x (`content/docs`) and
  `/docs/v1` is 404 (workspace Rule 9).
- **Development, or a build run with `FC_DOCS_V2=1`:** `/docs` is these pages,
  1.x is at `/docs/v1` with a banner pointing here (not indexed by search
  engines), and the docs top bar has a 2.0 / 1.x switch that keeps you on the
  same page when it exists in both. A 1.x-only page under `/docs` redirects to
  `/docs/v1`. The search API indexes both, tagged `v2` / `v1`.

This file is not served (`lib/source.ts` leaves it out). The sidebar is
`components/docs/docs-nav-v2.ts`; a test keeps it in step with these files.

**Publish day:** set `docsV2Live` to `true` and delete this file. Links into
the docs from the rest of the site (homepage, blog, sitemap, llms.txt) are
reviewed separately, with the rethink of those pages.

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
| `getting-started/your-first-form.md` | done | Rewritten for 2.0 2026-12-13: install, stepped form, validation, `showIf`, review, drafts |
| `getting-started/project-structure.md` | done | Import table, schema files, adapters and custom fields checked against source (2026-12-13) |
| `core-concepts/schema-anatomy.md` | done | `question.layout`: 12-column grid, `span`, `newRow`, `order`, `className` / `style` now kept |
| `core-concepts/display-modes.md` | done | Step counter (`stepNumber`/`stepCount`) and footprint; display steps verified (2026-12-13) |
| `core-concepts/multi-step-forms.md` | done | Rewritten for 2.0 2026-12-13; `progressStyle`, `navigation.showSectionList` and `allowSkip` noted as not read |
| `core-concepts/validation.md` | done | 21 rule types (19 + `custom`, `async`), `applyIf`, `severity`, `messages` and `<Form messages>` (2026-12-13) |
| `core-concepts/field-types.md` | done | 44 types (34 inputs + 10 display-only) counted; config keys checked against `question-types.ts` (2026-12-13) |
| `core-concepts/computed-fields.md` | done | Checked against `calculated-resolver.ts` and the expression parser; aggregate arguments cannot hold parentheses (2026-12-13) |
| `core-concepts/conditional-logic.md` | done | Hidden answers count as unanswered; all 25 operators with their exact rules; `combine` is `'AND'`/`'OR'` (lower case failed the schema check); hidden jump targets skipped (2026-12-13) |
| `core-concepts/telemetry.md` | done | Checked against `telemetry.ts`: defaults, three opt-outs, the one-time notice (2026-12-13) |
| `react/form-renderer.md` | done | `<Form>`, `useEngine` + `<FormRenderer engine>`, `layout`, lean loading; reference data (`data`, `/data`) 2026-12-13; address formats and `addressLookup` 2026-12-13 |
| `react/hooks.md` | done | `useEngine`, `useEngineState`, `useContentStatus`, `useField`, step hooks; `useFormEngine` as the 1.x hook (2026-12-13) |
| `react/theming.md` | done | Theme to CSS variables table, layout settings, dark mode; no presets in 2.0 `/react` (2026-12-13) |
| `react/custom-field-types.md` | done | Rewritten for 2.0 2026-12-13 (acceptance T4): `components` merges, `useField(id)`, FieldProps, `required` as a condition, FieldWrapper / fieldAria |
| `react/templates.md` | done | `@squaredr/fieldcraft/templates` (2026-12-13) |
| `submission/drafts-and-prefill.md` | done | Drafts resume on reload, `resumeDraft`, kept session id, server drafts need `draftStorage` (acceptance T2, 2026-12-13); prefill unchanged |
| `submission/adapters-overview.md` | done | Imports from `/adapters/*` subpaths (2026-12-13) |
| `submission/server-validation.md` | done | Imports, `telemetry: false`, template answers on the server (acceptance T3, 2026-12-13) |
| `pro/*` | renamed | Pro is separate; recheck at release |
| `migrating-from-1x.md` (was `deprecations.md`) | done | Grows with every 2.0 change |
| **new** `core-concepts/flow-map.md` | done | FlowMap, ContentPack and RuntimePack shapes, short codes, the untrusted-input checks, `expand`/`decode`, the round trip (2026-12-13) |
| `react/layouts.md` (new) | done | Grows with each layout. L3 app-shell and `header` added 2026-12-12; L4.1 `focus`, `header: "chapters"`, `keys` added 2026-12-12; L4.2 transitions (`motion`) 2026-12-12; L5 `split` and `aside` 2026-12-13; `stepper`, `embed`, `dialog` + `FormDialog` 2026-12-13; review step (`settings.review`) 2026-12-13: L6 complete |
| **new** `core-concepts/compiled-forms.md` | done | `compile`, flow / content / runtime, `useEngine({ flow })`, the content endpoint and its pack format, `firstStepContent` (acceptance T6, 2026-12-13) |
| **new** `core-concepts/answers-in-text.md` | done | `{{field}}`, fallbacks, what values show as, `formatValue`, escaping, the schema check, `useInterpolate` (L4.4, 2026-12-13) |
| **new** `react/loading.md` | done | The skeleton per layout and field type, 150ms delay, fade-in, `loading` setting, custom animation, `Loading` and `FieldSkeleton` slots, `useFormLoading` (2026-12-13) |
| **new** `react/slots.md` | done | `slots`: `Header`, `Navigation`, `ChoiceKey`, `Notice`; `useSlots`, `SlotsProvider`. Control pass C5, 2026-12-12. `StepTransition` added with L4.2 (2026-12-12); `Aside` with L5 (2026-12-13) |
| **new** `react/messages.md` | done | `messages` prop (keys or a function), placeholders, `useMessages`, `MessagesProvider`, `defaultMessages`. Control pass C1, 2026-12-12. Points to the engine `messages` on the validation page (C1b). Full key table generated from source, checked by a test (acceptance T4, 2026-12-13) |
| **new** `react/step-urls.md` | done | `useStepUrl`: what it syncs, the guard, history, router options, Next.js and React Router examples (2026-12-13) |

States: **todo** (2.0 changes it, not written yet), **renamed** (only
package names changed so far), **done**.
