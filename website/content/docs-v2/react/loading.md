---
title: Loading
description: What a form shows while a step's text or a field's code loads, and how to make it your own.
---

A form can be waiting for two things: a step's text (with the lean engine, which fetches each step as the respondent reaches it) or a field type's code (built-in fields download the first time a form uses them). Either way the renderer draws the step itself, with shapes in place of what has not arrived.

## The skeleton is the step

The skeleton is not a generic placeholder. It is the real step in the real layout, with every field drawn as the outline of its control:

| Field | Its shape |
|---|---|
| Text, email, number, date… | The label, then an input bar |
| Long text | A taller box |
| Single and multiple choice, yes/no, ranking | One row per option |
| Rating, NPS, opinion scale, Likert | A row of points |
| File, photo, signature | A drop area |
| Address, payment, repeater | Stacked bars |
| Info block, rich text, image, video, welcome screen | Lines, a block, a picture frame, a heading and button |

Each shape is built from the real component's own markup and classes, with its text masked (the real words, hidden behind the shimmer), so it is the real field's size: same height, same wrapping, same option rows, in every layout. A known label shows as text; text not yet arrived (lean engine) is a bar. The one exception is an image with no `height` in its config: nobody knows its height until the picture downloads. Section titles, the `focus` chapter header and the `split` panel (its intro and any section whose text has not arrived) keep their places too. Because the skeleton has the step's size and layout, nothing moves when the content lands.

Back and Next stay where they are but are held until the step arrives, so no one can move past a step they have not seen. Screen readers hear "Loading…" once.

## Timing and the hand-over

The skeleton appears only if loading takes longer than **150 ms**, so a quick load or a prefetched step never flashes grey. Its shapes have the real fields' sizes and spacing, so when the content arrives nothing moves. Once it shows, it stays at least **400 ms**, so it never blinks on and straight off. If the skeleton was showing, the hand-over is a crossfade: the step is there at once, and the skeleton, laid over it, fades out. If the load finished inside the delay, the skeleton never appeared, so the step simply fades in (240 ms). Either way there is no flash. A step reached by moving forward or back still slides as usual.

## Settings

```tsx
<FormRenderer engine={engine} layout={{ ...layouts.card, loading: { animation: 'pulse', delay: '300ms' } }} />
```

| `loading` | Default | What it does |
|---|---|---|
| `animation` | `'shimmer'` | `'shimmer'` (a highlight sweeps across), `'pulse'` (shapes fade in and out), `'none'`, or a name of your own |
| `delay` | `'150ms'` | How long a load runs before the skeleton shows, as a CSS time |
| `minDuration` | `'400ms'` | Once shown, the least time the skeleton stays |

Under reduced motion, shimmer and pulse stop; the shapes stay still.

## Your own animation

The form carries `data-loading` (`'content'` or `'fields'`) and `data-loading-animation` while it waits, and every shape has the class `fc-skeleton`. Give `animation` a name and style it:

```css
[data-loading-animation='glow'] .fc-skeleton {
  animation: my-glow 1.6s ease-in-out var(--fc-loading-delay) infinite;
}
```

These CSS variables tune the built-in look:

| Variable | Default | What it is |
|---|---|---|
| `--fc-skeleton-color` | the theme's border colour | The shapes' colour |
| `--fc-loading-delay` | `150ms` | Set from `loading.delay` |
| `--fc-reveal-duration` | `280ms` | How long the skeleton takes to fade out over the arrived step |
| `--fc-reveal-fade` | `240ms` | How long the step takes to fade in after a quick load |

## Your own skeleton

Two slots replace the built-in parts; see [Slots](/docs/react/slots).

- **`FieldSkeleton`** replaces one field's shape and keeps everything else. It gets `field` and `shape` (`'input'`, `'options'`, `'scale'`…).
- **`Loading`** replaces the whole thing: the skeleton and the failure notice. It gets `status` (`'loading'` or `'error'`), `reason` (`'content'` or `'fields'`), `retry`, `displayMode`, and `fields`, the step's fields with their `type` and `width`, so your own skeleton can take the step's shape.

```tsx
function MyLoading({ status, retry, fields }: LoadingSlotProps) {
  if (status === 'error') return <button type="button" onClick={retry}>Try again</button>
  return fields.map((f) => <div key={f.id} className={`my-skeleton my-skeleton--${f.type}`} />)
}
```

`useFormLoading()` gives any component inside the form the same `status`, `reason` and `retry`. `SkeletonField` and `skeletonShape(type)` are exported, to reuse the built-in shapes in your own layout.

## When loading fails

A failure shows a message with **Retry**, never a blank step. The text is `status.loadError` and `status.retry` in [messages](/docs/react/messages).
