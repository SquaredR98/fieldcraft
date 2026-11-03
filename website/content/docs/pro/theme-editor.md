---
title: Theme editor
description: Theming a FieldCraft form. The theme format, the twelve presets, the CSS serialiser, and where the visual editor is going.
---

## Where it is going

The visual ThemeEditor component is **being removed** from
`@squaredr/fieldcraft-pro`. It still ships in the current release and still
works; it will not ship in a future major.

It was a UI over a plain JSON object, and everything underneath it — the theme type, the CSS-variable bridge, the renderer that previews it — was already open source. Keeping the front end behind a licence gated the obvious half while giving away the useful half, so it is moving out.

**Nothing breaks when it goes.** A `FormEngineTheme` is a plain object, so a
theme you built with the editor stays valid for ever; only the clicking
surface moves.

**What replaces it, depending on what you want:**

| You want | Use | Available |
|----------|-----|-----------|
| To write a theme in code | [Theming](/docs/react/theming) — the format, the tokens, the CSS custom properties | Now, open source |
| Theme values as CSS variables | `themeToCssVars()` from `@squaredr/fieldcraft-react` | Now, open source |
| A ready-made starting point | `PRESET_FAMILIES` — twelve families, light and dark | Now, from `@squaredr/fieldcraft-pro`; moving to `-react` |
| To edit a theme by clicking | The hosted editor in [FieldCraft Builder](https://app.squaredr.tech) | Now |

The palette generator and the CSS import/export round-trip are part of the
editor and are not yet exported as standalone functions. They will land in
`@squaredr/fieldcraft-react` with the presets; until then, a
`FormEngineTheme` is a plain object you can build and serialise yourself.

## Theming without the editor

A `FormEngineTheme` is a plain object. There is no builder step and nothing to activate:

```tsx
import { FormEngineRenderer } from '@squaredr/fieldcraft-react'

const theme = {
  colors: {
    primary: '#2563EB',
    primaryForeground: '#FFFFFF',
    background: '#F9FAFB',
    surface: '#FFFFFF',
    text: '#111827',
    textMuted: '#6B7280',
    border: '#E5E7EB',
    borderFocus: '#2563EB',
  },
  shape: { radius: 'md' },
  spacing: { base: 16, fieldGap: 20 },
}

<FormEngineRenderer schema={schema} theme={theme} onSubmit={handleSubmit} />
```

If your host page already defines CSS custom properties, the renderer inherits them and you can skip the `theme` prop entirely. See [Theming](/docs/react/theming) for the full token list.

## Starting from a preset

```tsx
import { PRESET_FAMILIES } from '@squaredr/fieldcraft-pro'

// Twelve families, each with .light and .dark
<FormEngineRenderer
  schema={schema}
  theme={PRESET_FAMILIES.clinical.light}
  onSubmit={handleSubmit}
/>
```

A preset is just a `FormEngineTheme`, so spread it and override what you need:

```tsx
const theme = {
  ...PRESET_FAMILIES.clinical.light,
  colors: {
    ...PRESET_FAMILIES.clinical.light.colors,
    primary: '#0F766E',
  },
}
```

> **Availability.** The presets, palette generator and CSS serialiser ship in the next `@squaredr/fieldcraft-react` release. Until then they are importable from `@squaredr/fieldcraft-pro`. The theme format does not change either way.

## What Pro is now

`@squaredr/fieldcraft-pro` is the **FormBuilder** — the drag-and-drop visual designer, JSON editor, live preview and logic map. See [Visual builder](/docs/pro/visual-builder).
