---
title: Messages and translation
description: Change or translate every piece of text the renderer shows.
---

Every string the renderer draws on its own (button labels, progress, placeholders, status notices, screen-reader labels) comes from a message key. The defaults are English. Pass `messages` to replace some of them, or to plug in your translation library.

## Replace some keys

```tsx
<FormRenderer
  engine={engine}
  messages={{
    'nav.next': 'Weiter',
    'nav.back': 'Zurück',
    'progress.stepOf': 'Schritt {current} von {total}',
  }}
/>
```

Keys you leave out keep their English default. Keys are typed, so a misspelt key fails to compile.

## Placeholders and functions

`{name}` in a message is replaced with the value of that name. For plurals or anything conditional, give a function instead of a string:

```tsx
messages={{
  'choice.selectedCount': ({ count }) => (count === 1 ? '1 option chosen' : `${count} options chosen`),
}}
```

## Your translation library

Pass a function to handle every key. Return `undefined` for a key you do not translate, and the English default is used:

```tsx
messages={(key, vars) => (i18n.exists(key) ? i18n.t(key, vars) : undefined)}
```

## Where text comes from

From highest to lowest:

1. Text in the schema: a field's `placeholder`, `config.otherLabel`, `config.lowLabel`, the schema's navigation labels, and so on.
2. The renderer's own label props: `prevLabel`, `nextLabel`, `submitLabel`, `submitErrorLabel`.
3. `messages`.
4. The English defaults, exported as `defaultMessages`.

## In your own components

A custom field or any component inside the form reads the same text with `useMessages`, from `@squaredr/fieldcraft/react/messages`:

```tsx
import { useMessages } from '@squaredr/fieldcraft/react/messages'

function MyField({ field }: FieldProps) {
  const t = useMessages()
  return <button>{t('repeater.add')}</button>
}
```

Outside a `FormRenderer`, wrap your components in `<MessagesProvider messages={…}>`.

## All keys

`defaultMessages` lists every key with its English text. It and `useMessages` come from the `/react/messages` subpath, so a form that does not use them never downloads the fields' text up front; `coreMessages` (the renderer's own) is on the main entry:

```ts
import { defaultMessages, fieldMessages } from '@squaredr/fieldcraft/react/messages'
```

The groups are `nav.*` (Back, Next, Submit, the Enter hint), `progress.*`, `status.*` (loading, errors, completion), `draft.*`, `errors.*`, `choice.*`, `country.*`, `phone.*`, `address.*`, `name.*`, `date.*`, `time.*`, `appointment.*`, `file.*`, `image.*`, `consent.*`, `nps.*`, `rating.*`, `ranking.*`, `repeater.*`, `signature.*`, `payment.*`, `pageBreak.*` and `video.*`.

Validation messages ("This field is required") come from the engine, not the renderer: pass `messages` to `createEngine` or `useEngine` (see [Validation](/docs/core-concepts/validation#changing-or-translating-the-messages)).
