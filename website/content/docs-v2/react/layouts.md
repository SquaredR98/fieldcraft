---
title: Layouts
description: How a form is framed on screen — card or a full page, where progress and buttons go, how wide it is, and how fields share rows.
---

How a form *moves* (all at once, a section per step, a question per step) is the schema's `settings.displayMode`. How it is *framed* is the layout, a prop of the renderer:

```tsx
<FormRenderer engine={engine} layout="spread" />
<Form schema={schema} layout={{ progress: 'bottom', maxWidth: '560px', align: 'center' }} />
```

`layout` takes a preset's name, or part of a layout object; anything left out comes from `card`.

## Presets

| Preset | For | What it does |
|---|---|---|
| `card` (default) | Most forms | Each section in a card, progress on top, Back / Next under the step (pinned to the bottom on phones). Fields stack one per row unless they ask for less. |
| `spread` | Dense data entry on a wide screen: admin edits, settings, back-office entry | Sections laid on the page, separated by a rule. Fields fill rows in responsive columns (up to 4). Compact section titles. No progress. The buttons in a sticky bar. At most 1920px wide. |
| `app-shell` | App screens: mobile checkout, sign-up, booking | A header pinned to the top with the form title, "Step 2 of 4" and the progress bar; the form scrolls beneath it; Back and Next pinned to the bottom. The form sits in a centred column (40rem) while both bars span the screen. |
| `focus` | One question at a time: intake, onboarding, quizzes, pulse surveys | The question large, in the middle of the screen. A pinned header with Back and "Part 2 of 4 · Section" over a bar with one segment per section. The one main button pinned to the bottom, full width on a phone. Choices lettered A, B, C; pressing a letter picks it. |
| `split` | Onboarding, long intakes, anything where context helps | A tinted panel down the left: "Part 2 of 3", the current section's title and description, and the journey (every section, done / current / upcoming). The fields sit beside it, centred in their column. On a phone the panel becomes a strip on top with the part and the title, and the buttons are pinned to the bottom. |
| `stepper` | Claims, KYC, long journeys where people move back and forth | A rail of steps down the left, joined by a line: done (a tick), current, upcoming, and skipped. A step is a button when the respondent can go there. The step's own title and fields sit beside the rail. On a phone the rail becomes a strip, "Step 2 of 4 · Incident", that opens the list; the buttons are pinned to the bottom. |
| `embed` | A form inside someone else's page or widget | No card, no progress, no landmarks of its own: sections render as plain blocks (not labelled regions), so the host page's outline stays the host's. Back / Next under the step. The form fills the space it is given. |
| `dialog` | A form in a modal, a drawer or any panel of fixed height | The form fills its container and scrolls inside it; the title and progress stick to the container's top and Back / Next / Submit to its foot, even when the step is short. Pinned to the container, not the screen, so it works in any dialog. |

`app-shell` works in every display mode: in stepped and conversational the header counts steps or questions, and in classic, which has no steps, it shows the title alone. A pinned header, like the sticky footer, uses `position: fixed`, so inside a container with `transform` or `contain: layout` it pins to that container.

`focus` is made for conversational mode. In stepped mode it shows a section per screen with the same header, without letter keys by default, since several questions share the screen. Classic has no steps, so the `focus` preset is drawn as `card` with a console warning in development. Letter keys never fire while the respondent is typing in a field, or with Ctrl, Cmd or Alt held. They are on by default only in conversational mode; set `keys: 'letters'` to use them in stepped or classic too. With several lettered questions on screen, a letter goes to the one that has focus, and does nothing when none has.

`spread` suits classic mode best (every section on one screen). In stepped mode it shows the current section at full width. In conversational mode it does not fit, so the `spread` preset is drawn as `card`, and in development a console warning says so.

**Your settings win.** These corrections apply only to a preset named by string. A layout object you write yourself, even one spread from a preset (`{ ...layouts.spread }`), is drawn exactly as set; in development a console warning notes the mismatch.

## The layout object

```ts
type Layout = {
  shell: 'card' | 'page' | 'focus' | 'split' | 'stepper' | 'embed' | 'dialog'
  progress: 'top' | 'bottom' | 'none'
  navigation: 'inline' | 'sticky' | 'responsive' | 'none' // sticky: pinned to the bottom; responsive: pinned on phones only
  header: 'none' | 'pinned' | 'chapters' // pinned: title and progress fixed to the top; chapters: Back and 'Part 2 of 4'
  placement: 'stack' | 'auto'            // how fields fill the 12-column grid
  sections: 'full' | 'compact' | 'hidden'
  labels: 'top' | 'side'                 // side: label in its own column
  density: 'comfortable' | 'compact'     // spacing between fields and sections
  choices: 'vertical' | 'horizontal'     // how choice fields lay out their options
  keys: 'none' | 'letters' | 'numbers' | string[] // keys that pick a choice, shown on each option
  motion: Motion                         // how each step comes in: see Transitions
  aside: 'both' | 'intro' | 'journey' | 'none' // what the split panel shows
  maxWidth?: string                      // a CSS length; unset fills the container
  align?: 'left' | 'center'              // where a narrower form sits
}
```

Presets are plain objects, so you can start from one and change a value:

```tsx
import { layouts } from '@squaredr/fieldcraft/react'

<FormRenderer engine={engine} layout={{ ...layouts.spread, sections: 'hidden' }} />
```

### Progress and navigation

`progress` puts the display mode's progress above the step, below it, or nowhere. `navigation: 'sticky'` pins the buttons in a full-width bar to the bottom of the screen, clear of the phone's safe area. The form leaves room at its end so its last fields scroll above the bar, and a field scrolled into view by focus stops above it, never under it. The bar uses `position: fixed`, so inside a container with `transform` or `contain: layout` (a modal, a preview frame) it pins to that container instead. `navigation: 'responsive'` keeps the buttons under the step on wide screens and pins them the same way on phones (768px and narrower); `card`, `split` and `stepper` use it. Set `navigation: 'inline'` to keep them under the step on phones too. `navigation: 'none'` hides the built-in Back / Next / Submit so you can draw your own (see [Your own navigation](/docs/react/form-renderer#your-own-navigation)). The older switches still work and win when they turn something off: `settings.showProgress: false` and `hideNavigation`.

### Width

`maxWidth` limits the form's width; `align: 'center'` centres it in a wider container.

### Placement

Each section lays its fields on a 12-column grid (see [Schema anatomy](/docs/core-concepts/schema-anatomy#layout)).

- **`stack`**: a field takes a full row unless its `layout` asks for less (`span`, `width` or `columns`).
- **`auto`**: fields without hints fill rows in equal columns, as many as the form's width allows. Wide types (long text, file upload, address, matrix…) and display blocks (section headers, info blocks, rich text, images, video, welcome and thank-you screens) take a full row.

| Width of the form | Fields per row |
|---|---|
| 1400px and wider | 4 |
| 1000px to 1400px | 3 |
| 600px to 1000px | 2 |
| narrower | 1 |

Every field fills its column, and columns line up from row to row. The width is the form's own, not the screen's, so a form in a narrow panel gets fewer columns. A legal name spans three columns. A field with `span`, `width` or `columns` keeps its own size.

`choices` sets how choice fields (single and multiple choice) lay out their options: one per line (`vertical`, `card`'s default) or in rows that wrap (`horizontal`, `spread`'s). A field's own `config.layout` wins.

### Section presentation

| Value | Shows |
|---|---|
| `full` | The title and the description |
| `compact` | The title only, as a small label |
| `hidden` | No visible title. Screen readers still announce it, so the section keeps its name. |

A section can override the layout in the schema:

```json
{ "id": "contact", "title": "Contact", "presentation": "full", "questions": [] }
```

### Labels and density

`labels: 'side'` puts each label in its own column beside its field, with the input, help text and error in a second column: suited to one-column admin and data-entry forms. When the form is narrower than about 34rem, labels go back on top. `density: 'compact'` tightens the space between fields (inputs keep their full height). `spread` is compact by default; side labels are opt-in:

```tsx
<FormRenderer engine={engine} layout={{ ...layouts.spread, labels: 'side', placement: 'stack' }} />
```

### Choice keys

`keys` labels each option of a choice question with the key that picks it: `'letters'` (A, B, C), `'numbers'` (1 to 9), or your own list, such as `['q', 'w', 'e']`; options past the end of the list get no key. `useChoiceKeys(ref, keys)` gives the same keyboard handling to your own components, and `choiceKey(keys, index)` returns the key an option shows.

### Transitions

In stepped and conversational mode each step comes in with an animation: from the right when the respondent moves forward, from the left when they go back (also when logic sends them back along their path). Every preset uses `slide`; the first screen does not animate.

```tsx
layout={{ ...layouts.focus, motion: 'fade' }}
layout={{ ...layouts.focus, motion: { enter: 'rise', first: 'fade', duration: '300ms', stagger: '40ms' } }}
```

| `motion` | What it does |
|---|---|
| `'slide'`, `'fade'`, `'rise'` | Our styles. `rise` comes up from below (down from above when going back) |
| `'none'` | Steps change at once |
| any other name | Yours: style `.fc-step[data-motion="your-name"]` in CSS |
| `{ enter, first, stagger, duration, distance }` | `enter` for every step after the first; `first` for the first screen (default `'none'`); `stagger` brings the fields of a step in one after another, this far apart; `duration` (default `220ms`) and `distance` (default `24px`) as CSS values |

The step that comes in is a `<div class="fc-step">` carrying `data-motion` (its style), `data-direction` (`forward` or `back`) and `data-first` on the first screen, so your CSS can do anything with it:

```css
.fc-step[data-motion='zoom'] { animation: my-zoom 250ms ease-out backwards; }
.fc-step[data-motion='zoom'][data-direction='back'] { animation-name: my-zoom-back; }
```

Only the step coming in animates; the one leaving is removed at once, so the same fields never exist twice on the page. When the respondent's system asks for reduced motion, our styles become a short fade. Use `animation-fill-mode: backwards` (not `both` or `forwards`) in your own styles: a transform left in place after the animation would make the step the containing block for any fixed-position overlay inside it.

For an animation library, or to animate the step leaving, replace the frame with the `StepTransition` slot, which gets `stepId`, `direction`, `isFirst`, `motion` and `reducedMotion` (see [Slots](/docs/react/slots#steptransition)). `useStepTransition(engine)` gives the same values anywhere, and `useReducedMotion()` reads the system setting.

### The split panel

`aside` picks what the `split` panel shows: `'both'` (the default: intro over journey), `'intro'` (part, title and description), `'journey'` (the list of sections), or `'none'`. The section's heading moves out of the body into the panel; it stays in the body for screen readers. It works in stepped mode (its natural pair) and conversational mode, where the panel follows the section of the question on screen. Classic mode, with every section already on screen, shows the journey as links to each section and no intro.

Replace the panel with your own (an illustration, a testimonial, a support link) through the `Aside` slot; see [Slots](/docs/react/slots#aside). Section titles and descriptions in the panel take `{{field}}` like any text.

### The stepper rail

Each step's status comes from the respondent's path, as the engine records it:

| Status | Meaning | Clickable |
|---|---|---|
| `done` | On their path and passed (including steps after the current one, when they went back) | Yes, when the engine allows: going forward needs the steps in between to be valid |
| `current` | Where they are | No |
| `upcoming` | Not reached yet | No |
| `skipped` | Reached once, then left behind when an answer changed the route; shown dimmed with "Skipped". Its answers are kept in case they come back | No |

Clicking goes through the engine's `goToStep`, so the rail can never skip validation. In conversational mode the rail lists sections and follows the question on screen; in classic mode every section is a link to it.

`useStepList(engine)` gives the same steps (`id`, `title`, `status`, `canGo`, `go()`), and the `Stepper` slot replaces the rail (see [Slots](/docs/react/slots#stepper)). The text is in `messages`: `stepper.label`, `stepper.skipped`, and the screen-reader status words `stepper.status.*`.

### The review step

Not a layout but a step any layout adds. Turn it on in the schema:

```ts
settings: { displayMode: 'stepped', review: true }
```

The last step's button then reads "Review answers". It checks every answer first: if one is invalid, it shows the error on that answer's step instead. Otherwise it opens the review, which lists every answer grouped by section (hidden and display fields left out, unanswered ones marked "Not answered"), each section with an Edit button. Submit happens only from the review, and Back returns to the last step.

Edit goes to that section through the engine's `goToStep`, so it opens only steps the respondent can reach. There, the button reads "Back to review" and returns straight to the review, re-checked. In classic mode Edit closes the review and the whole form is there to change. In the `stepper` layout every step shows done while the review is open.

`useReviewSections(engine)` gives the same sections (`id`, `title`, `answers` of `{ id, label, value }`, `canEdit`, `edit()`), and the `Review` slot replaces the summary while the buttons stay (see [Slots](/docs/react/slots#review)). The text is in `messages`: `review.title`, `review.open`, `review.return`, `review.edit`, `review.editSection` (Edit's screen-reader name, with `{section}`) and `review.empty`.

### In a dialog or drawer

Give the form a container of fixed height and `layout="dialog"`; your own modal (shadcn, Radix, any other) works as it is:

```tsx
<YourDialog open={open}>
  <div style={{ height: '36rem' }}>
    <FormRenderer engine={engine} layout="dialog" />
  </div>
</YourDialog>
```

Or use FieldCraft's own, which keeps focus inside, closes on Escape and with its close button, and puts focus on the first field:

```tsx
import { FormDialog, FormRenderer } from '@squaredr/fieldcraft/react'

<FormDialog open={open} onOpenChange={setOpen} title="Request a demo" side="right">
  <FormRenderer engine={engine} layout="dialog" />
</FormDialog>
```

`side` is `'center'` (a modal) or `'right'` (a drawer). `title` names the dialog for screen readers; `description` adds a description. The dialog renders at the end of the page; if your theme's CSS variables are scoped to part of the page rather than set on it, pass `container` (an element inside that part) so the dialog picks them up. The close button's text is the `dialog.close` message, or `closeLabel`. Sizes: `--fc-dialog-width` (32rem), `--fc-dialog-height` (40rem), `--fc-drawer-width` (28rem).

### Sizes you can change

The layouts read these CSS variables, with the defaults shown. Set them on the form, or anywhere above it, at any breakpoint:

| Variable | Default | What it is |
|---|---|---|
| `--fc-header-space` | `5rem` | Room left above the form for a pinned header |
| `--fc-footer-space` | `4.5rem` | Room left below the form for the sticky bar |
| `--fc-focus-offset` | `11rem` | In `focus`, how much the question area's height leaves for the bars |
| `--fc-focus-button-grow` | `0 1 auto`, `1` under 640px | In `focus`, how the bar's button grows (`1` fills the bar) |
| `--fc-aside-width` | `20rem` | The `split` panel's width |
| `--fc-aside-background` | the primary colour at 6% over the page | The `split` panel's tint |
| `--fc-split-main-width` | `40rem` | The widest the fields get beside the panel |
| `--fc-split-min-height` | `100cqh` (the screen, or the nearest size container) | How tall the panel runs |
| `--fc-stepper-width` | `16rem` | The `stepper` rail's width |
| `--fc-stepper-main-width` | `40rem` | The widest the step gets beside the rail |
| `--fc-frame-width` | the layout's `maxWidth` | The column the pinned bars line their content up with |

Our rules sit in CSS cascade layers, so any CSS of yours that is not in a layer wins over them, whatever its specificity.

## Where settings come from

From lowest to highest: the preset, then the theme's `layout` settings (`maxWidth`, `alignment`, `progressPosition`; see [Theming](/docs/react/theming)), then the `layout` prop. So a theme that sets `progressPosition: 'top'` shows progress even on `spread`, unless the `layout` prop says `progress: 'none'`.
