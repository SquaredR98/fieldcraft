---
title: Your own UI (slots)
description: Replace the header, buttons, choice keys or field notes with your own components.
---

The renderer draws a few things around your fields: a header, the Back / Next / Submit buttons, the key badge on each option, and the notes under a field. Each one can be replaced. Pass your component in `slots`; it gets the same state and actions the built-in one uses, and anything you leave out stays ours.

```tsx
<FormRenderer engine={engine} layout="focus" slots={{ Header: MyHeader, Navigation: MyButtons }} />
```

## Header

Drawn when the layout has a header (`header: 'pinned'` in `app-shell`, `'chapters'` in `focus`).

```tsx
import type { HeaderSlotProps } from '@squaredr/fieldcraft/react'

function MyHeader({ kind, title, progress, chapters, navigation, backLabel }: HeaderSlotProps) {
  return (
    <header className="my-header">
      {kind === 'chapters' && (
        <button type="button" onClick={navigation.back} disabled={!navigation.canGoBack}>
          {backLabel}
        </button>
      )}
      <span>{kind === 'chapters' ? chapters.title : title}</span>
      {progress && <progress value={progress.percent} max={100} />}
    </header>
  )
}
```

| Prop | What it is |
|---|---|
| `kind` | `'pinned'` or `'chapters'`: which header the layout asks for |
| `title` | The form's title |
| `progress` | `{ unit, current, total, percent }`, or `null` in classic mode |
| `chapters` | `{ current, total, title, sections: [{ id, title, state }] }` |
| `navigation` | `{ canGoBack, canGoForward, isLast, isSubmitting, back, next }` |
| `backLabel` | The Back text, from `prevLabel` or `messages` |

The built-in header is fixed to the top of the screen. Yours is placed where the header goes; position it as you like. The form still leaves `--fc-header-space` above itself, which you can set.

## Navigation

Replaces the buttons in every display mode.

```tsx
import type { NavigationSlotProps } from '@squaredr/fieldcraft/react'

function MyButtons({ navigation, labels, showBack, className }: NavigationSlotProps) {
  return (
    <div className={className}>
      {showBack && (
        <button type="button" onClick={navigation.back} disabled={!navigation.canGoBack}>
          {labels.back}
        </button>
      )}
      <button type="submit" disabled={navigation.isSubmitting}>
        {navigation.isSubmitting ? labels.submitting : navigation.isLast ? labels.submit : labels.next}
      </button>
    </div>
  )
}
```

| Prop | What it is |
|---|---|
| `navigation` | `back()` and `next()` (each returns whether it moved; `next()` never submits), `canGoBack`, `canGoForward`, `isLast` (forward means submit), `isSubmitting` |
| `labels.back`, `labels.next`, `labels.submit`, `labels.submitting` | The button text, from your label props or `messages` (`nav.back`, `nav.next`, `nav.submit`, `nav.submitting`), already translated |
| `showBack` | Whether to draw Back here |
| `className` | Our positioning class, for your outer element |

Make the forward button `type="submit"`. The form then advances on Next, and on the last step submits with your `onSubmit` and error handling; Enter works too. Calling `navigation.next()` yourself moves a step but never submits.

`showBack` is `false` when Back is drawn elsewhere (the `focus` header) or the schema hides it. `className` carries our positioning class, `fc-nav--sticky`, when the layout pins the bar to the bottom: put it on your outer element to keep that, or leave it off to place the bar yourself.

## ChoiceKey

Replaces the badge on each option when the layout sets `keys`. The keyboard handling stays ours.

```tsx
function MyKey({ label, index, selected }: ChoiceKeySlotProps) {
  return <kbd className={selected ? 'my-key my-key--on' : 'my-key'}>{label}</kbd>
}
```

## Notice

Replaces the non-blocking notes (`severity: 'warning'` or `'info'`) shown under a field once it is touched.

```tsx
function MyNotice({ fieldId, notices }: NoticeSlotProps) {
  return notices.map((n) => <p key={n.message} className={`note note--${n.severity}`}>{n.message}</p>)
}
```

## StepTransition

Wraps each step in stepped and conversational mode, in place of our animated frame. Use it for an animation library, or to animate the step that leaves:

```tsx
import { AnimatePresence, motion } from 'motion/react'
import type { StepTransitionSlotProps } from '@squaredr/fieldcraft/react'

function Slide({ stepId, direction, motion: style, reducedMotion, children }: StepTransitionSlotProps) {
  const x = style === 'none' || reducedMotion ? 0 : direction === 'back' ? -40 : 40
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div key={stepId} initial={{ opacity: 0, x }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -x }}>
        {children}
      </motion.div>
    </AnimatePresence>
  )
}
```

| Prop | What it is |
|---|---|
| `stepId` | The question (conversational) or section (stepped) on screen |
| `direction` | `'forward'`, `'back'`, or `null` before the first move |
| `isFirst` | True on the first screen |
| `motion` | The layout's style for this entrance, or `'none'` when nothing should move |
| `reducedMotion` | True when the person's system asks for less motion |

Key your own element by `stepId`. If you animate the leaving step, wait for it to leave before the new one mounts (`mode="wait"` above): two copies of the same fields on the page at once would share ids, so labels and screen readers would point at the wrong one.

## Aside

Replaces the `split` layout's side panel.

```tsx
function Story({ intro, chapters }: AsideSlotProps) {
  return (
    <aside className="my-aside">
      <img src={`/art/${chapters.current}.svg`} alt="" />
      <h2>{intro?.title}</h2>
      <p>Step {chapters.current} of {chapters.total}</p>
    </aside>
  )
}
```

| Prop | What it is |
|---|---|
| `show` | What the layout's `aside` asks for: `'both'`, `'intro'` or `'journey'` |
| `intro` | `{ title, description }` of the current section, filled in; absent in classic mode |
| `chapters` | `{ current, total, title, sections: [{ id, title, state }] }` |
| `displayMode` | `'classic'`, `'stepped'` or `'conversational'` |

Yours is placed in the panel's column, so the two-column layout and the phone stack stay ours; style its contents as you like.

## Stepper

Replaces the `stepper` layout's rail. It gets `steps` (each `{ id, title, status, canGo, go }`), `current` and `total` (the position among steps not skipped), and `displayMode`.

```tsx
function MyRail({ steps }: StepperSlotProps) {
  return (
    <ol>
      {steps.map((s) => (
        <li key={s.id} data-status={s.status}>
          {s.canGo ? <button type="button" onClick={s.go}>{s.title}</button> : s.title}
        </li>
      ))}
    </ol>
  )
}
```

## Review

Replaces the review step's summary (with `settings.review`); its heading and buttons stay. It gets `sections` (each `{ id, title, answers, canEdit, edit }`, an answer being `{ id, label, value }` with `value` already formatted as text, `""` when unanswered) and `onEdit(section)`, which goes to that section and makes its button lead back to the review. Call `onEdit` rather than `section.edit()` so that happens.

```tsx
function MySummary({ sections, onEdit }: ReviewSlotProps) {
  return sections.map((s) => (
    <section key={s.id}>
      <h3>{s.title}</h3>
      {s.answers.map((a) => <p key={a.id}>{a.label}: {a.value || '—'}</p>)}
      {s.canEdit && <button type="button" onClick={() => onEdit(s)}>Change</button>}
    </section>
  ))
}
```

The `Stepper` slot also gets `reviewing`, true while the review is open.

## Loading and FieldSkeleton

`Loading` replaces the loading skeleton and the failure notice; `FieldSkeleton` replaces one field's shape while it loads. Their props and examples are on [Loading](/docs/react/loading#your-own-skeleton).

## Inside your own components

`useSlots()` returns the slots of the nearest form, and `SlotsProvider` sets them for components outside one. To build a piece from scratch rather than replace it, the same state is available as hooks: see [Your own header and buttons](/docs/react/hooks#your-own-header-and-buttons).
