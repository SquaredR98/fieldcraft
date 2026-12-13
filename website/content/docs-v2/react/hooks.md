---
title: Hooks
description: Four React hooks for accessing engine state, field values, validation errors, and navigation progress.
---

## useFormEngine

Creates and manages a `FormEngine` instance. This is the primary hook — it returns the engine with all methods plus a reactive `state` property.

```ts
function useFormEngine(
  schema: FormEngineSchema,
  options?: EngineOptions
): FormEngine & { state: FormState }
```

### Usage

```tsx
import { useFormEngine } from '@squaredr/fieldcraft/react'

function CustomForm({ schema }) {
  const engine = useFormEngine(schema, {
    onSubmit: async (response) => {
      await fetch('/api/submit', { method: 'POST', body: JSON.stringify(response) })
    },
  })

  const { state } = engine

  return (
    <div>
      <h1>{engine.getSchema().title}</h1>
      <p>{state.progressPercent}% complete</p>

      {engine.getVisibleFields(state.currentSectionId).map((field) => (
        <div key={field.id}>
          <label>{field.label}</label>
          <input
            value={(state.values[field.id] as string) || ''}
            onChange={(e) => engine.setValue(field.id, e.target.value)}
            onBlur={() => engine.touchField(field.id)}
          />
          {state.errors[field.id]?.map((err) => (
            <p key={err} style={{ color: 'red' }}>{err}</p>
          ))}
        </div>
      ))}

      {state.canGoPrev && <button onClick={() => engine.prevSection()}>Back</button>}
      {state.canGoNext && <button onClick={() => engine.nextSection()}>Next</button>}
      {!state.canGoNext && <button onClick={() => engine.submit()}>Submit</button>}
    </div>
  )
}
```

### EngineOptions

```ts
type EngineOptions = {
  mode?: 'controlled' | 'uncontrolled'
  initialValues?: Record<string, unknown>
  prefillValues?: Record<string, unknown>
  adapters?: SubmitAdapter | SubmitAdapter[]
  draftAdapter?: DraftAdapter
  analytics?: AnalyticsAdapter
  onSubmit?: (response: FormResponse) => void | Promise<void>
  onStateChange?: (state: FormState) => void
  onSectionChange?: (sectionId: string, index: number) => void
  onFieldChange?: (fieldId: string, value: unknown) => void
  validators?: Record<string, CustomValidator>
  asyncValidators?: Record<string, AsyncValidator>
  sessionToken?: string
}
```

### Engine methods

The returned engine includes all `FormEngine` methods:

| Method | Description |
|--------|-------------|
| `setValue(id, value)` | Set a field's value |
| `setValues(values)` | Set multiple values at once |
| `touchField(id)` | Mark a field as touched (enables error display) |
| `clearField(id)` | Clear a field's value |
| `nextSection()` | Navigate to next section (validates current section first) |
| `prevSection()` | Navigate to previous section |
| `jumpTo(sectionId)` | Jump to a specific section |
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

### Stability

The engine is created once in a `useRef` and survives React Strict Mode double-mounts. The `subscribe` and `getSnapshot` functions passed to `useSyncExternalStore` are stable references.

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

The props carry the same ids as the built-in fields (`{id}-label`, `{id}-help`, `{id}-error`), so the label names the control, help and error describe it, and `aria-invalid` / `aria-required` are set: a custom field is as accessible as ours without knowing how ours are wired. Spread `inputProps` on a single control and add `value` and `onChange`; for a set of controls (radio buttons, several inputs), spread `groupProps` on the wrapper and `groupLabelProps` on the element holding its name.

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
