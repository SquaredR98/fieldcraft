---
title: Custom field types
description: Draw a field your own way, or add a field type of your own, and keep it labelled, described and validated like the built-in ones.
---

## Your component for a type

`components` maps a field type to your component. It is merged over the
built-in fields, so pass only yours; a built-in type you name is replaced,
and a new name adds a type:

```tsx
<Form schema={schema} components={{ pain_scale: PainScaleField }} onSubmit={save} />
```

In the schema, a custom type is used like any other (`type: 'pain_scale'`);
the schema check accepts any type name, and `required` and `validation` work
as for the built-ins. Do not spread `defaultRegistry` into `components`: it
imports every built-in field at once, where the form would otherwise load
only the ones it uses.

## Building one with `useField`

Inside a form, `useField(id)` gives your component everything: the value
and a setter, the error once the field has been changed or left, whether it
is required (conditions already worked out), and the props that tie a label,
help text and error to the control the way the built-in fields do.

```tsx title="PainScaleField.tsx"
import { useField, type FieldProps } from '@squaredr/fieldcraft/react'

export function PainScaleField({ field }: FieldProps) {
  const f = useField(field.id)
  const current = typeof f.value === 'number' ? f.value : null

  return (
    <div {...f.groupProps}>
      <span {...f.groupLabelProps}>
        {f.label}
        {f.required && <span aria-hidden="true"> *</span>}
      </span>
      {f.helpText && <p {...f.helpProps}>{f.helpText}</p>}
      <div style={{ display: 'flex', gap: 4 }}>
        {Array.from({ length: 11 }, (_, n) => (
          <button
            key={n}
            type="button"
            aria-pressed={current === n}
            disabled={f.disabled}
            onClick={() => {
              f.setValue(n)
              f.touch()
            }}
          >
            {n}
          </button>
        ))}
      </div>
      {f.error && <p {...f.errorProps}>{f.error}</p>}
    </div>
  )
}
```

For a single control, spread `labelProps` on the `<label>` and `inputProps`
on the input (then add `value` and `onChange`). For several controls, as
here, `groupProps` and `groupLabelProps` name the group. Either way the
error is announced (`role="alert"`) and linked to the control, and the
control is marked invalid and required for screen readers. Every value
`useField` returns is listed in [Hooks](/docs/react/hooks#usefield).

## FieldProps

Your component also receives these props, if you prefer to work from them:

```ts
type FieldProps = {
  field: Question                 // the field as the schema has it
  value: unknown
  error?: string[]                // shown once touched
  touched: boolean
  disabled: boolean
  readonly: boolean
  onChange: (value: unknown) => void
  onBlur: () => void
  onFocus: () => void
  theme: FormEngineTheme
  customProps?: Record<string, unknown>
  fieldValues?: Record<string, unknown>   // every answer, for fields that read others
}
```

`field.required` is `boolean | ConditionExpression`: a field can be required
only when another answer says so. Use `useField(field.id).required` (a plain
boolean, the condition worked out) rather than passing `field.required` to
`aria-required`.

To keep the built-in look (label, help, error under the field), wrap your
control in `FieldWrapper` from `@squaredr/fieldcraft/react/fields`, and give
the control `fieldAria(field, hasError)`. That helper points
`aria-describedby` at the field's help id when the field has help text, so render
the help (FieldWrapper does) or leave the helper out. For ids of your own (extra inputs, as a legal-name field has), build them from `fieldDomId(field)`, so they stay unique when the page has more than one form.

## Replacing a built-in field

The same `components` prop replaces a built-in type for the whole form:

```tsx
<Form schema={schema} components={{ short_text: MyTextField }} />
```

To change only part of a built-in field (its label row, its notices), see
[Slots](/docs/react/slots); to change its look, [Theming](/docs/react/theming).
