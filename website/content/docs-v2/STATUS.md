# docs-v2 — status

The 2.0 documentation, written while 2.0 is built. **Not published:** this
folder is not registered in `website/source.config.ts`, so the site never
builds or serves it (workspace Rule 9: no public docs for an unpublished
package). The live docs in `content/docs` describe 1.x and stay accurate to
1.x.

**At release:** register this folder as the `docs` collection (served at
`/docs`), move 1.x to `/docs/v1` with a version switcher, and delete this
file.

**Rule:** every 2.0 change updates its page here in the same task, and this
table.

Created 2026-12-12 as a copy of the 1.x docs. Package names were changed
mechanically: `@squaredr/fieldcraft-core` → `@squaredr/fieldcraft`,
`@squaredr/fieldcraft-react` → `@squaredr/fieldcraft/react`, install lines
add the optional peers. `-adapters` and `-templates` keep their 1.x names
until they are folded into the package. `-pro` is a separate product.

## Pages

| Page | State | What 2.0 changes |
|---|---|---|
| `index.md` | todo | Overview: one package, its entries |
| `getting-started/installation.md` | done | One package, optional peers, stylesheet import, engine-only install, `/lean` |
| `getting-started/your-first-form.md` | todo | `<Form>`, stylesheet import |
| `getting-started/project-structure.md` | todo | Package layout |
| `core-concepts/schema-anatomy.md` | done | `question.layout`: 12-column grid, `span`, `newRow`, `order`, `className` / `style` now kept |
| `core-concepts/display-modes.md` | todo | Path (footprint), `goToStep`, progress in conversational |
| `core-concepts/multi-step-forms.md` | todo | Back retraces the path, deep links, `showProgress: false` in conversational |
| `core-concepts/validation.md` | todo | Every error shown; a failed submit shows errors on untouched fields |
| `core-concepts/field-types.md` | todo | No deprecation notices; counts from source |
| `core-concepts/computed-fields.md` | renamed | Check examples |
| `core-concepts/conditional-logic.md` | partly done | Hidden answers count as unanswered (done); examples still to check |
| `core-concepts/telemetry.md` | renamed | Check examples |
| `react/form-renderer.md` | done | `<Form>`, `useEngine` + `<FormRenderer engine>`, `layout`, lean loading |
| `react/hooks.md` | todo | `useEngine`, `useEngineState`, `useContentStatus`, `useStepUrl` |
| `react/theming.md` | todo | `theme.layout` all four work; warning / success colours |
| `react/custom-field-types.md` | renamed | Check examples |
| `react/templates.md` | renamed | Templates still a separate package |
| `submission/drafts-and-prefill.md` | todo | Drafts save the path |
| `submission/adapters-overview.md` | renamed | Adapters still a separate package |
| `submission/server-validation.md` | renamed | Check examples |
| `pro/*` | renamed | Pro is separate; recheck at release |
| `migrating-from-1x.md` (was `deprecations.md`) | done | Grows with every 2.0 change |
| **new** `core-concepts/flow-map.md` | todo | `compile`, flow map / content / runtime, `createFlowEngine`, `/lean` |
| **new** `react/layouts.md` | todo | The layout model: `card`, progress, navigation, width, placement |
| **new** `react/step-urls.md` | todo | `useStepUrl`, `goToStep` / `canGoToStep` |

States: **todo** (2.0 changes it, not written yet), **renamed** (only
package names changed so far), **done**.
