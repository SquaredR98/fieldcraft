---
title: Multi-step forms
description: Split forms into sections with step navigation, a step counter that follows the respondent's path, per-step validation, branching, and a URL per step.
---

## Display modes

The `settings.displayMode` property controls how sections are rendered:

| Mode | Behaviour |
|------|-----------|
| `classic` | All visible sections render on one scrollable page. A single Submit button at the bottom. |
| `stepped` | One section at a time. Next/Back buttons. Progress bar. **(default)** |
| `conversational` | One question at a time. Enter key to advance. Question-level progress. |

```ts
settings: {
  displayMode: 'stepped',
  showProgress: true,
}
```

For a full guide on each mode with examples, see [Display modes](/docs/core-concepts/display-modes). Where progress and the buttons sit is set by the [layout](/docs/react/layouts).

## Navigation

In `stepped` mode, the engine manages navigation state:

```ts
// FormState navigation properties
currentSectionId: string
currentSectionIndex: number         // Among visible sections
totalVisibleSections: number
progressPercent: number             // 0–100
visibleSectionIds: string[]
visitedSectionIds: string[]
canGoNext: boolean
canGoPrev: boolean
isCurrentSectionValid: boolean
```

### Navigation methods

```ts
import { createEngine } from '@squaredr/fieldcraft'

const engine = createEngine(schema)

engine.nextSection()        // Validate, then move to the next section; false if blocked
engine.prevSection()        // Move back along the path taken
engine.jumpTo('section-id') // Jump directly to a visible section
```

`nextSection()` validates the current section before advancing. If validation fails, the user stays on the current section and errors are displayed.

### Navigation settings

```ts
settings: {
  navigation: {
    showBack: true,            // Show "Back" button
    nextLabel: 'Continue',     // Custom button labels
    backLabel: 'Go Back',
  },
}
```

`navigation.showSectionList` and `navigation.allowSkip` are accepted by the schema, but neither the engine nor the React renderer reads them. For a list of steps the respondent can click, use the `stepper` layout or [`useStepList`](#hooks-for-your-own-step-ui).

## Step counter and footprint

The engine records the path the respondent actually took. Both are on the state:

| Property | Meaning |
|----------|---------|
| `state.footprint` | Step ids in the order the respondent was on them, up to the furthest point reached. Section ids in stepped mode, question ids in conversational mode. Empty in classic mode. |
| `state.footprintIndex` | Where the current step sits in `footprint`. `-1` when it is empty. |
| `state.stepNumber` | The respondent's position on the path (`footprintIndex + 1`). |
| `state.stepCount` | `stepNumber` plus the steps the current answers lead to. |

The counter follows the route, not the section list. If an answer sends the respondent past two sections, those two are not counted. If a later answer changes the route, `stepCount` changes with it. `progressPercent` (stepped) and `questionProgressPercent` (conversational) follow the same counter. Both `stepNumber` and `stepCount` are `0` in classic mode.

Back retraces `footprint`. Ids repeat when a backward jump revisits a step. Answers live in `state.values`, never in the footprint. Saved drafts keep the footprint and check it again on resume.

### Going to a step

```ts
engine.canGoToStep('billing')  // true only if the step is on the path, still shown,
                               // and nothing between here and there is invalid
engine.goToStep('billing')     // moves if canGoToStep allows it, else returns false
```

Neither validates the way `nextSection()` does. They are a guard for a request that names a step, such as a URL or a clickable step list. Classic mode has no steps, so both return `false` there.

### A URL for each step

`useStepUrl` keeps the current step in the URL. A step named in the URL opens only if `goToStep` allows it; otherwise the URL is put back to where the respondent is. Moving to a new step adds a history entry, so the browser's Back and Forward walk the path.

```tsx
import { FormRenderer, useEngine, useStepUrl } from '@squaredr/fieldcraft/react'

function Checkout() {
  const engine = useEngine(schema, { onSubmit: save })
  useStepUrl(engine) // ?step=<id>
  return <FormRenderer engine={engine} />
}
```

| Option | Default | Description |
|--------|---------|-------------|
| `param` | `"step"` | Query parameter that holds the step id |
| `read` | the query parameter | Read the step id from the URL |
| `write` | `history` push or replace | Write the step id to the URL |
| `subscribe` | `popstate` | Be told when the URL changes outside the form |

Pass `read`, `write` and `subscribe` to use your router instead.

## Progress tracking

```ts
settings: {
  showProgress: true,   // false hides the progress bar
}
```

`progressStyle` (`'bar'`, `'steps'`, `'percentage'`) is in the schema type but the React renderer does not read it. How progress is drawn comes from the layout: a bar on top or bottom, "Step 2 of 4" in the pinned header, or the stepper rail. To draw your own, use the hooks below.

Hidden sections (where `showIf` is `false`) are not counted.

## Per-section validation

When the user clicks "Next", the engine validates only the current section's visible fields. If any field has errors, navigation is blocked and errors are displayed.

```ts
const result = engine.validateSection('contact-details')
// { valid: false, errors: { email: ['Enter a valid email.'] }, firstErrorFieldId: 'email' }
```

On submit, the engine validates all visible fields across all sections.

## Conditional sections

Sections with `showIf` are dynamically included or excluded from navigation:

```ts
{
  id: 'developer_questions',
  title: 'Developer Experience',
  showIf: { field: 'role', operator: 'eq', value: 'developer' },
  questions: [/* ... */],
}
```

If the user selects "Developer", this section appears in the navigation flow. If they change their answer, it disappears and the step counter adjusts.

## Jump rules (branching)

Use `onExit` on a section to create branching flows:

```ts
{
  id: 'triage',
  title: 'Triage',
  questions: [/* severity selector */],
  onExit: {
    rules: [
      {
        condition: { field: 'severity', operator: 'eq', value: 'critical' },
        jumpTo: 'escalation',
      },
      {
        condition: { field: 'severity', operator: 'eq', value: 'low' },
        jumpTo: 'self_service',
      },
    ],
    default: 'general_support',
  },
}
```

Rules are evaluated in order — first match wins. If no rule matches and no `default` is set, the next section in array order is used.

Jump rules and `showIf` work together but serve different purposes:
- `showIf` controls whether a section exists in the form
- `onExit` controls which section comes next when leaving

## Screens that ask nothing

In conversational mode a display field with `step: true` becomes a step of its own: a chapter card, an explainer, a result. It sits on the footprint and counts in the step counter, and is never validated. See [Display modes](/docs/core-concepts/display-modes#screens-that-ask-nothing).

## A review before Submit

`settings: { review: true }` adds a review of every answer, grouped by step
with an Edit button for each, after the last step; Submit happens from there.
See [Layouts: the review step](/docs/react/layouts#the-review-step).

## Hooks for your own step UI

| Hook | Returns |
|------|---------|
| `useSectionProgress(engine)` | Section index, `stepNumber`, `stepCount`, `progressPercent`, visited ids, `canGoNext`, `canGoPrev` |
| `useStepProgress(engine)` | `{ unit, current, total, percent }` for the display mode's steps; `null` in classic mode |
| `useStepNavigation(engine)` | `canGoBack`, `canGoForward`, `isLast`, `isSubmitting`, and `back()` / `next()` for your own buttons |
| `useStepList(engine)` | `{ steps, current, total }`; each step has `id`, `title`, `status`, `canGo`, `go()` |

```tsx
import { useSectionProgress } from '@squaredr/fieldcraft/react'
import type { FormEngine } from '@squaredr/fieldcraft'

function ProgressHeader({ engine }: { engine: FormEngine }) {
  const { stepNumber, stepCount, progressPercent } = useSectionProgress(engine)

  return (
    <div>
      <p>Step {stepNumber} of {stepCount}</p>
      <div style={{ width: `${progressPercent}%` }} />
    </div>
  )
}
```

`next()` from `useStepNavigation` moves forward a step; it does not submit. On the last step, a submit button inside the form does.

## Next steps

- [Layouts](/docs/react/layouts) — progress, the stepper rail, the review step
- [Form](/docs/react/form-renderer) — the main component and its props
- [Hooks](/docs/react/hooks) — the full hook list
- [Drafts & prefill](/docs/submission/drafts-and-prefill) — persist answers across sessions

## Related reading

- [Build a Multi-Step Survey in 5 Minutes](/blog/build-multi-step-survey) — hands-on tutorial building a 3-step survey
- [Conversational Forms: One Question at a Time](/blog/conversational-forms) — the conversational display mode
