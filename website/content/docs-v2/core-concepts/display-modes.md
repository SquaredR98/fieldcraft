---
title: Display modes
description: Control how your form is presented — all at once, one section at a time, or one question at a time.
---

FieldCraft supports three display modes that change how the form is rendered without altering your schema structure. Set the mode via `settings.displayMode` in your schema.

## Stepped (default)

One section at a time with Back/Next navigation and a progress bar. The user advances through sections sequentially. Validation runs per-section before allowing navigation.

```ts
import type { FormEngineSchema } from '@squaredr/fieldcraft'

const schema = {
  id: 'onboarding',
  version: '1.0.0',
  title: 'Onboarding',
  settings: {
    displayMode: 'stepped',
    showProgress: true,
    navigation: {
      showBack: true,
      nextLabel: 'Continue',
      backLabel: 'Go Back',
    },
    submitButton: {
      label: 'Complete Setup',
    },
  },
  sections: [/* ... */],
  submitAction: { type: 'callback' },
} satisfies FormEngineSchema
```

### Stepped mode settings

| Setting | Type | Default | Description |
|---------|------|---------|-------------|
| `showProgress` | `boolean` | `true` | Show or hide the progress bar |
| `navigation.showBack` | `boolean` | `true` | Show or hide the Back button |
| `navigation.nextLabel` | `string` | `"Next"` | Label for the Next button |
| `navigation.backLabel` | `string` | `"Back"` | Label for the Back button |
| `submitButton.label` | `string` | `"Submit"` | Label for the Submit button on the last section |

### State properties

```ts
const state = engine.getState()

state.currentSectionId       // ID of the active section
state.currentSectionIndex    // 0-based index among visible sections
state.totalVisibleSections   // Total visible sections
state.progressPercent        // 0–100
state.canGoNext              // Can advance to next section
state.canGoPrev              // Can go back to previous section
state.stepNumber             // Position on the respondent's path (1-based)
state.stepCount              // That plus the steps their answers lead to
state.footprint              // Section ids visited, in order
state.footprintIndex         // Where the current section sits in footprint
```

The step counter follows the path the respondent takes, not the section list. When a branch skips sections, they are not counted, and the count changes as answers change the route. `progressPercent` follows it. See [Multi-step forms](/docs/core-concepts/multi-step-forms#step-counter-and-footprint).

## Classic

All visible sections render on a single scrollable page. No navigation buttons — just a Submit button at the bottom. Suited for short forms or forms where users need to see all fields at once.

```ts
settings: {
  displayMode: 'classic',
}
```

In classic mode, section-level navigation methods (`nextSection`, `prevSection`) still work programmatically but there are no navigation buttons rendered. Validation runs across all sections on submit.

## Conversational

One question at a time, Typeform-style. The user sees a single question with a progress counter and can advance with the Enter key or the Next button. Validation runs per-question before allowing navigation.

```ts
settings: {
  displayMode: 'conversational',
}
```

### Question-level navigation

Conversational mode uses question-level navigation that flattens all visible steps across all sections into a single sequence: every question, plus display fields that are steps of their own (see [Screens that ask nothing](#screens-that-ask-nothing)).

#### Engine methods

```ts
engine.nextQuestion()          // Validate current question, advance to next
engine.prevQuestion()          // Go back to previous question (no validation)
engine.getVisibleQuestions()   // Get all visible steps in order
```

`nextQuestion()` validates the current question before advancing. If validation fails, the user stays on the current question and the error is displayed. It returns `true` on success, `false` if blocked.

`prevQuestion()` does not validate — users can always go back.

Both methods automatically cross section boundaries. If the next question is in a different section, the engine updates `currentSectionId` and fires the `onSectionChange` callback.

#### State properties

```ts
const state = engine.getState()

state.currentQuestionId         // ID of the active question
state.currentQuestionIndex      // 0-based index among all visible questions
state.totalVisibleQuestions     // Total visible steps (questions and screens)
state.questionProgressPercent   // 0–100 (question-level)
state.stepNumber                // Position on the respondent's path (1-based)
state.stepCount                 // That plus the steps their answers lead to
state.footprint                 // Question ids visited, in order
state.canGoNextQuestion         // Can advance to next question
state.canGoPrevQuestion         // Can go back to previous question
```

#### VisibleQuestion type

`getVisibleQuestions()` returns an array of `VisibleQuestion` objects:

```ts
import type { VisibleQuestion } from '@squaredr/fieldcraft'

type VisibleQuestion = {
  question: Question    // The question definition
  sectionId: string     // Parent section ID
  globalIndex: number   // 0-based index across all sections
}
```

### Keyboard support

In the React renderer, conversational mode supports:

- **Enter** — advance to next question (or submit on the last question)
- Enter is not intercepted inside `<textarea>` fields (where Enter creates a new line)

### Screens that ask nothing

Display fields (`section_header`, `info_block`, `page_break`, `welcome-screen`, `thank-you-screen`, `rich-text`, `image`, `video`, `divider`, `spacer`) never hold an answer. In conversational mode each one is either a step of its own or shown with a question:

- **A step of its own**: a welcome screen, and any display field with `step: true`. It gets its own screen, its place on the respondent's path (Back returns to it), and counts in progress. It is never validated, and the forward button reads **Continue**. Use it for chapter cards, explainers, a video, or a result.
- **Shown with a question**: every other display field appears above the question after it in the same section. One at the end of a section, with no question after it, appears below the section's last question. Nothing is dropped.

```json
{ "id": "part2", "type": "info_block", "label": "Part 2", "step": true,
  "config": { "type": "info_block", "content": "Now, a few questions about your symptoms." } }
```

`step` is for display fields only: on a question the schema check rejects it, since every question is already a step. A welcome screen that should sit above the first question instead of on its own screen says `step: false`. In classic and stepped mode `step` changes nothing: there, sections are the steps and display fields show in place.

`isDisplayType(type)` and `isQuestionStep(field)` from `@squaredr/fieldcraft` apply the same rules in your own code. In the React renderer the step frame carries `data-kind="presentation"` on such a step, and `useStepTransition` and the `StepTransition` slot get `kind`.

Steps hidden by `showIf` are excluded. If one becomes visible after the respondent answers a previous question, it is inserted into the sequence.

## Switching modes at runtime

Display mode is read from the schema at engine creation time. To switch modes, create a new engine with a modified schema:

```tsx
import { Form } from '@squaredr/fieldcraft/react'

const [mode, setMode] = useState<'stepped' | 'classic' | 'conversational'>('stepped')

const schema = useMemo(() => ({
  ...baseSchema,
  settings: { ...baseSchema.settings, displayMode: mode },
}), [baseSchema, mode])

// key={mode} forces re-mount with a fresh engine
<Form key={mode} schema={schema} onSubmit={handleSubmit} />
```

## Next steps

- [Multi-step forms](/docs/core-concepts/multi-step-forms) — section navigation, jump rules, progress tracking
- [Layouts](/docs/react/layouts) — where progress and buttons sit in each mode (`focus` is built for one question at a time)
- [Form](/docs/react/form-renderer) — the main component and its props
- [Theming](/docs/react/theming) — customize the look of any display mode
