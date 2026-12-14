---
title: Hooks
description: Hooks for creating the engine, reading its state, drawing your own fields, and following the respondent's steps.
---

## useEngine

Creates the engine once and returns it. You get the real engine object with every method, not a wrapper. Pass it to `<FormRenderer engine={engine}>`, or draw the form yourself with the hooks below.

```ts
function useEngine(schema: FormEngineSchema, options?: EngineOptions): FormEngine
function useEngine(input: { flow, content?, runtime? }, options?: FlowEngineOptions): LeanEngine
```

```tsx
import { FormRenderer, useEngine } from '@squaredr/fieldcraft/react'
import type { FormEngineSchema } from '@squaredr/fieldcraft'

const schema = {
  /* ... */
} satisfies FormEngineSchema

function ContactForm() {
  const engine = useEngine(schema, {
    onSubmit: async (response) => {
      await fetch('/api/submit', { method: 'POST', body: JSON.stringify(response) })
    },
  })
  return <FormRenderer engine={engine} />
}
```

A schema gives the full engine. A flow map (`{ flow }`, with optional `content` and `runtime`) gives the lean engine, which can load its text step by step. See [Loading](/docs/react/loading).

- The engine is created on the first render and kept. Later changes to the schema or the options are ignored. To start over with a different form, change the component's `key`.
- It is safe in React Strict Mode. The engine is never destroyed on unmount, so the second mount does not subscribe to a dead engine.
- If you only need a form on the page, `<Form schema={schema} onSubmit={...} />` creates the engine for you. See [Form](/docs/react/form-renderer).

### Options

```ts
type EngineOptions = {
  mode?: 'controlled' | 'uncontrolled'
  initialValues?: Record<string, unknown>
  prefillValues?: Record<string, unknown>
  adapters?: SubmitAdapter | SubmitAdapter[]
  draftAdapter?: DraftAdapter
  analytics?: AnalyticsAdapter
  onSubmit?: (response: FormResponse) => void | Promise<void>
  beforeSubmit?: (response: FormResponse) => FormResponse | false | Promise<FormResponse | false>
  onStateChange?: (state: FormState) => void
  onSectionChange?: (sectionId: string, index: number) => void
  onFieldChange?: (fieldId: string, value: unknown) => void
  onValidationComplete?: (result: ValidationResult) => void
  validators?: Record<string, CustomValidator>
  asyncValidators?: Record<string, AsyncValidator>
  formatValue?: FormatValue
  messages?: ValidationMessagesInput
  sessionToken?: string
}
```

`FlowEngineOptions` adds `loadContent`, `prefetch` and `retry` for step-by-step text.

### Engine methods

| Method | Description |
|--------|-------------|
| `setValue(id, value)` | Set a field's value |
| `setValues(values)` | Set multiple values at once |
| `touchField(id)` | Mark a field as touched (enables error display) |
| `clearField(id)` | Clear a field's value |
| `nextSection()` | Navigate to next section (validates current section first) |
| `prevSection()` | Navigate to previous section |
| `jumpTo(sectionId)` | Jump to a specific section |
| `canGoToStep(id)` | Whether the respondent may open this step now |
| `goToStep(id)` | Open the step if `canGoToStep` allows it; returns whether it moved |
| `validate()` | Validate all visible fields |
| `validateSection(sectionId)` | Validate a single section |
| `submit()` | Submit the form |
| `saveDraft()` | Save current state as a draft |
| `loadDraft()` | Load a saved draft |
| `clearDraft()` | Clear the saved draft |
| `getVisibleSections()` | Get array of currently visible sections |
| `getVisibleFields(sectionId)` | Get visible fields for a section |
| `isFieldRequired(id)` | Check if a field is currently required |
| `isFieldVisible(id)` | Check if a field is currently visible |
| `isFieldDisabled(id)` | Check if a field is currently disabled |
| `getFieldError(id)` | Get error messages for a field |
| `getSchema()` | Get the original schema |
| `subscribe(listener)` | Subscribe to state changes (returns unsubscribe function) |
| `getState()` | Get current state snapshot |
| `destroy()` | Clean up the engine |

## useEngineState

Reads the engine's state and re-renders when it changes.

```ts
function useEngineState(engine: FormEngine): FormState
function useEngineState<T>(
  engine: FormEngine,
  select: (state: FormState) => T,
  isEqual?: (a: T, b: T) => boolean
): T
```

```tsx
import { useEngineState } from '@squaredr/fieldcraft/react'

function Header({ engine }) {
  const state = useEngineState(engine)
  const name = useEngineState(engine, (s) => s.values.name)
  return <p>{state.progressPercent}% complete. Hello, {String(name ?? '')}</p>
}
```

With a selector, the component re-renders only when the selected value changes. Values are compared with `Object.is`, or with `isEqual` when you pass one (use it when the selector returns a new array or object each time). An inline selector is fine: it does not resubscribe on every render.

## useContentStatus

For a lean engine that loads its text step by step: `"ready"`, `"loading"` or `"error"` for the current step.

```ts
function useContentStatus(engine: FormEngine): 'ready' | 'loading' | 'error'
```

```tsx
function Gate({ engine }) {
  const status = useContentStatus(engine)
  if (status === 'loading') return <p>Loading...</p>
  if (status === 'error') return <button type="button" onClick={() => engine.retryContent()}>Retry</button>
  return null
}
```

Text arriving changes no engine state, so `useEngineState` would not re-render for it. This hook does. On a full engine it always returns `"ready"`. `retryContent()` exists on the lean engine only.

## useStepUrl

Keeps the current step in the URL, so Back, Forward and a shared link work. It is documented on its own page: [Step URLs](/docs/react/step-urls).

```tsx
const engine = useEngine(schema)
useStepUrl(engine)
```

## useFormEngine

The 1.x hook, kept so existing code keeps working. It is `useEngine` plus `useEngineState`: the engine's methods and a reactive `state` in one object.

```tsx
const { state, setValue, submit } = useFormEngine(schema, { onSubmit })
```

For new code, prefer `useEngine`, which returns the engine itself, and read state with `useEngineState`.

## useField

Everything a hand-built field needs, from one hook. Use it when the built-in fields and slots are not enough and you draw the control yourself, inside `<FormRenderer>` (through `components`) or with no renderer at all:

```tsx
import { useField } from '@squaredr/fieldcraft/react'

function EmailField({ engine }: { engine: FormEngine }) {
  const f = useField(engine, 'email')
  if (!f.visible) return null
  return (
    <div>
      <label {...f.labelProps}>{f.label}</label>
      <input {...f.inputProps} type="email" value={(f.value as string) ?? ''} onChange={(e) => f.setValue(e.target.value)} />
      {f.helpText && <p {...f.helpProps}>{f.helpText}</p>}
      {f.error && <p {...f.errorProps}>{f.error}</p>}
    </div>
  )
}
```

Inside a form (in a component passed through `components`), leave the engine out: `useField(field.id)` uses the form's own engine, even with `<Form schema>`, where you never hold it. Outside a form, pass the engine; without one it throws and says so. See [Custom field types](/docs/react/custom-field-types).

The props carry the same ids as the built-in fields (the field's id with `-label`, `-help`, `-error`, after a prefix unique to each form, so two forms on one page never share an id), so the label names the control, help and error describe it, and `aria-invalid` / `aria-required` are set: a custom field is as accessible as ours without knowing how ours are wired. Spread `inputProps` on a single control and add `value` and `onChange`; for a set of controls (radio buttons, several inputs), spread `groupProps` on the wrapper and `groupLabelProps` on the element holding its name.

| Returns | What it is |
|---|---|
| `value`, `setValue(value)` | The answer; setting it runs validation and logic as for the built-in fields |
| `label`, `helpText`, `placeholder` | The field's text with `{{field}}` filled in |
| `error` | The first error, once the field has been changed or left (or a submit was tried) |
| `errors` | Every error message |
| `notices` | Non-blocking messages (`severity: 'warning'` / `'info'`), once the field has been left |
| `visible`, `required`, `disabled`, `readonly` | Following the schema's conditions |
| `options` | `{ value, label }` choices, for fields that have them |
| `touch()` | Marks the field as left (`inputProps.onBlur` does it) |
| `labelProps`, `inputProps`, `groupProps`, `groupLabelProps`, `helpProps`, `errorProps` | The attributes above |
| `field` | The field as the schema has it |

It redraws only when this field changes (its value, errors, visibility, or text that names another answer). The single-purpose hooks below remain for smaller needs.

## useFieldValue

Subscribe to a single field's value. Re-renders only when that specific field changes.

```ts
function useFieldValue(engine: FormEngine, fieldId: string): unknown
```

```tsx
function PriceDisplay({ engine }) {
  const price = useFieldValue(engine, 'total_price')

  return <p>Total: ${typeof price === 'number' ? price.toFixed(2) : '—'}</p>
}
```

## useFieldError

Subscribe to a field's validation errors. Returns the error array or `undefined`.

```ts
function useFieldError(engine: FormEngine, fieldId: string): string[] | undefined
```

```tsx
function FieldWithError({ engine, fieldId }) {
  const errors = useFieldError(engine, fieldId)

  return (
    <div>
      {errors?.map((err) => (
        <p key={err} className="error">{err}</p>
      ))}
    </div>
  )
}
```

## useSectionProgress

Subscribe to multi-step navigation state. Returns a progress object.

```ts
function useSectionProgress(engine: FormEngine): SectionProgress
```

```ts
type SectionProgress = {
  currentSectionId: string
  currentSectionIndex: number
  totalVisibleSections: number
  progressPercent: number   // follows stepNumber / stepCount
  stepNumber: number        // position along the respondent's path
  stepCount: number         // that, plus the steps their answers lead to
  visitedSectionIds: string[]
  canGoNext: boolean
  canGoPrev: boolean
}
```

```tsx
function StepIndicator({ engine }) {
  const progress = useSectionProgress(engine)

  return (
    <div>
      Step {progress.stepNumber} of {progress.stepCount}
      <progress value={progress.progressPercent} max={100} />
    </div>
  )
}
```

`stepNumber` and `stepCount` follow the path the respondent is on: when a jump rule skips a section, it is not counted, and when an answer changes the route the count changes with it. `currentSectionIndex` and `totalVisibleSections` are positions among all visible sections, for navigation, not for a counter.

## Your own header and buttons

The state the built-in headers and buttons use is available as hooks, so you can draw your own with the same logic. They work in every display mode.

```tsx
import { useChapters, useStepNavigation, useStepProgress } from '@squaredr/fieldcraft/react'

function MyHeader({ engine }) {
  const step = useStepProgress(engine)    // { unit, current, total, percent }, or null in classic
  const parts = useChapters(engine)       // { current, total, title, sections: [{ id, title, state }] }
  const nav = useStepNavigation(engine)   // { canGoBack, canGoForward, isLast, isSubmitting, back, next }
  return (
    <header>
      <button type="button" onClick={nav.back} disabled={!nav.canGoBack}>Back</button>
      Part {parts.current} of {parts.total}: {parts.title}
      {step && <progress value={step.percent} max={100} />}
    </header>
  )
}
```

- `useStepProgress` counts questions in conversational mode (`unit: 'question'`) and sections in stepped mode (`unit: 'section'`). Classic has no steps, so it returns `null`.
- `useChapters` marks each visible section `done`, `current` or `upcoming`, as the `focus` layout's segmented bar does.
- `useStepNavigation` moves by question or by section to match the display mode. `next()` never submits: on the last step (`isLast`), render a `type="submit"` button inside the form and the renderer submits, with your `onSubmit` and error handling.
- `useStepList` lists the sections as steps with their status (`done`, `current`, `upcoming`, `skipped`), `canGo` and `go()`, as the `stepper` rail shows them.
- `useReviewSections` lists every visible section with its answers as text, `canEdit` and `edit()`, as the review step shows them (see [Layouts](/docs/react/layouts#the-review-step)).
- `useReferenceData` gives your own fields the reference lists passed to the renderer as `data` (see [Reference data](/docs/react/form-renderer#reference-data)).
- `useChoiceKeys(ref, keys)` gives your own components the choice-key handling (see [Layouts](/docs/react/layouts#choice-keys)).

## Next steps

- [Theming](/docs/react/theming) — customise colours, typography, and spacing
- [Custom field types](/docs/react/custom-field-types) — build your own field components
- [Form](/docs/react/form-renderer) — the all-in-one component
- [Step URLs](/docs/react/step-urls) — keep the current step in the address bar
