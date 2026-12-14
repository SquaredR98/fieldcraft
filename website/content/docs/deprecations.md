---
title: Deprecations
description: The planned removal of twenty field types was cancelled. Every field type stays in the free package. What the 1.x warnings mean.
---

## The field removal is cancelled

An earlier version of this page said twenty field types would be removed from `@squaredr/fieldcraft-react` on 2027-07-01, nineteen of them moving to the Pro package. **That plan was cancelled on 2026-11-25.** Every field type stays in the free, MIT-licensed package, in 1.x and in 2.0.

Nothing to do, and nothing to migrate.

## The warnings in 1.x

Version 1.12.0 and later print a one-off development warning for those twenty types, saying they are scheduled for removal. **The warning is out of date and safe to ignore**: the types are staying. Production builds never print it.

The exported lists that drove the warning (`DEPRECATED_FIELD_TYPES`, `REPLACED_FIELD_TYPES`, `DEPRECATION_REMOVAL_DATE`) still exist in 1.x, so code that imports them keeps compiling. 2.0 removes the warnings and those exports.

## `rich-text` stays, and formatted labels are the better fit for question text

`rich-text` is not going anywhere. For text that belongs to a question, though, formatting the question itself works better than a separate block: a separate block reads as unrelated content to a screen reader, does not render in conversational mode, and is left behind when questions are reordered.

Before:

```ts
{ id: 'intro', type: 'rich-text',
  config: { type: 'rich-text', format: 'markdown',
            content: 'Over the **last 2 weeks**, how often…' } },
{ id: 'q1', type: 'likert', label: 'Little interest or pleasure' }
```

After:

```ts
{ id: 'q1', type: 'likert',
  label: 'Over the **last 2 weeks**, how often have you been bothered by:\n\nLittle interest or pleasure in doing things',
  labelFormat: 'markdown' }
```

For standalone explanatory text, `info_block` takes `contentFormat`:

```ts
{ id: 'why', type: 'info_block',
  config: { type: 'info_block', contentFormat: 'markdown',
            content: 'We ask for this because **your insurer requires it**.' } }
```

### What the formatting supports

Bold, italic, `code`, links, lists and line breaks. Deliberately **not** headings, images or tables: an `<h1>` inside a question label breaks the document outline, and an image there is almost always a layout accident.

Content is sanitised with DOMPurify against an explicit allow-list. Schemas often come from a database row, so label text is treated as untrusted input even when you wrote it yourself.

## Still deprecated

- **`debounceMs` on async validators** (since core 1.11.0). Unrelated to the field types above.
