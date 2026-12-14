---
title: Answers in text
description: Put an answer, or a value the form works out, into a label, help text or screen with {{field}}.
---

Any text a respondent reads can include an answer: write the field's `id` in double braces.

```json
{ "id": "name", "type": "short_text", "label": "Your first name" },
{ "id": "why", "type": "long_text", "label": "What brings you here, {{name}}?" },
{
  "id": "result", "type": "info_block", "label": "Result", "step": true,
  "config": { "type": "info_block", "content": "Thanks, {{name|there}}. Your score is {{score}}." }
}
```

The text updates as the answer changes, and a calculated field (`{{score}}` above) works like any other.

## Where it works

- A field's `label`, `helpText` and `placeholder`.
- Every text in a field's `config`: an info block's `content`, a welcome screen's `heading` and `description`, and so on.
- A section's `title` and `description`, which also feed the `focus` layout's chapter header.
- The form's `title`, in the pinned header.

Option labels are not filled in.

## What it shows

| The answer | What the text shows |
|---|---|
| Text or a number | As entered |
| A choice | The option's label (`Express`), not its stored value (`exp`) |
| Several choices | Their labels, joined with commas |
| Yes / no | The field's `trueLabel` / `falseLabel`, else `Yes` / `No` |
| Unanswered, or on a hidden field | The fallback after `|`, or nothing |

`{{name|there}}` reads "there" until `name` is answered. Only answers the respondent can currently see are used: a question hidden by `showIf` gives its fallback, even if it was answered before it was hidden.

To format values yourself (currency, dates, a locale, other words for yes and no), pass `formatValue` when you create the engine. Return `undefined` to keep the default:

```ts
const engine = createEngine(schema, {
  formatValue: (value, field) =>
    field.type === 'number' && field.id === 'price'
      ? new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' }).format(Number(value))
      : undefined,
})
```

## Safe by default

An answer is something the respondent typed, so it is always shown as plain text. In a Markdown label (`labelFormat: 'markdown'`) its Markdown symbols are escaped, so an answer can never become a link or bold text; in HTML content (`rich-text` with `format: 'html'`) it is HTML-escaped. Your own text around it keeps its formatting.

## Checked when the form loads

A `{{field}}` that names a field the form does not have is a schema error, like a condition that refers to an unknown field, so a typo shows up at once instead of as a blank.

## In your own code

- `engine.interpolate(text, { escape })` fills in a text from the current visible answers. Pass `escapeMarkdown` or `escapeHtml` (exported from `@squaredr/fieldcraft`) for text in that format.
- `interpolate(text, values, fields, options)`, `textRefs(text)` (the ids a text names) and `displayValue(value, field)` are exported as plain functions.
- In React, `useInterpolate()` returns the same `fill(text, options)` for the nearest form, and `interpolateField(field, fill)` fills a whole field, as the renderer does before handing it to a field component. Custom field components get the field already filled in.
