---
title: Theming
description: Customise colours, typography, spacing, and shape with theme objects, CSS custom properties, and auto-inherited host page styles.
---

## How theming works

FieldCraft's renderer uses **CSS custom properties** (`--background`, `--foreground`, `--primary`, etc.) to control visual appearance. There are three ways to theme a form, from simplest to most flexible:

1. **Auto-inherit** — if your host page defines shadcn-style CSS variables at `:root`, the renderer picks them up automatically. No code needed. Where you define none, the form uses its own defaults; they never override yours. (Browsers without CSS `@property`, Safari before 16.4 and Firefox before 128, take the defaults even when you define your own.)
2. **Theme object** — pass a `FormEngineTheme` to the `theme` prop for explicit control.
3. **CSS overrides** — target `--fc-*` variables in your own stylesheets.

## Auto-inherit from host page

If your page already defines CSS custom properties like `--background`, `--foreground`, `--primary`, `--border`, etc. (the standard shadcn/ui pattern), `Form` inherits them automatically:

```tsx
import { Form } from '@squaredr/fieldcraft/react'

// No theme prop needed — inherits from your page's CSS variables
<Form schema={schema} onSubmit={handleSubmit} />
```

A `theme` prop overrides only the values you set. Everything else keeps inheriting.

## Custom theme object

Build a `FormEngineTheme` to control every visual aspect. All properties are optional. Unset values fall back to the host page's CSS variables, then to the stylesheet's defaults. `FormEngineTheme` is exported from both `@squaredr/fieldcraft` and `@squaredr/fieldcraft/react`.

```ts
import type { FormEngineTheme } from '@squaredr/fieldcraft/react'

const myTheme = {
  colors: {
    primary: '#0066cc',
    primaryForeground: '#ffffff',
    secondary: '#f0f0f0',
    secondaryForeground: '#333333',
    error: '#dc2626',
    errorForeground: '#ffffff',
    warning: '#f59e0b',
    success: '#22c55e',
    surface: '#ffffff',
    background: '#fafafa',
    text: '#111111',
    textMuted: '#666666',
    textDisabled: '#aaaaaa',
    border: '#e0e0e0',
    borderFocus: '#0066cc',
    inputBackground: '#ffffff',
  },
  typography: {
    fontFamily: 'Inter, system-ui, sans-serif',
    scale: 'comfortable',            // 'compact' | 'comfortable' | 'spacious'
    questionSize: '1rem',
    labelSize: '0.875rem',
    helpTextSize: '0.75rem',
    bodySize: '0.875rem',
  },
  shape: {
    radius: 'md',                    // 'none' | 'sm' | 'md' | 'lg' | 'full'
    inputRadius: '6px',
    buttonRadius: '6px',
    cardRadius: '8px',
  },
  spacing: {
    base: 16,
    sectionGap: 32,
    fieldGap: 24,
    inputPaddingX: 12,
    inputPaddingY: 8,
  },
  layout: {
    maxWidth: '640px',
    alignment: 'left',               // 'left' | 'center'
    progressPosition: 'top',         // 'top' | 'bottom' | 'none'
    sectionLayout: 'card',           // 'card' | 'flat' | 'bordered'
  },
} satisfies FormEngineTheme
```

Spacing values are numbers in pixels. Sizes and radii (`questionSize`, `inputRadius`, `maxWidth`) are CSS strings.

Pass it to the renderer:

```tsx
<Form schema={schema} theme={myTheme} onSubmit={handleSubmit} />
```

## How theme colours map to variables

`themeToCssVars()` writes each colour twice: as `--fc-color-*`, and onto the shadcn-style variable the components read.

| Theme colour | Variables set |
|--------------|---------------|
| `primary` | `--primary` |
| `primaryForeground` | `--primary-foreground` |
| `secondary`, `secondaryForeground` | `--secondary`, `--secondary-foreground` |
| `error`, `errorForeground` | `--destructive`, `--destructive-foreground` |
| `warning` | `--warning` |
| `success` | `--success` |
| `surface` | `--card`, `--popover`, `--accent` |
| `background` | `--background`, `--muted` |
| `text` | `--foreground`, `--card-foreground`, `--popover-foreground`, `--accent-foreground`, and the form's own `color`, so its text never takes the host page's colour |
| `textMuted` | `--muted-foreground` |
| `border` | `--border`, `--input` |
| `borderFocus` | `--ring` |
| `inputBackground` | `--input-background` |
| `textDisabled` | `--fc-color-text-disabled` only |

`warning` and `success` colour the notices under fields and any warning or success state. They have defaults in the stylesheet, so you only set them to change the tint.

Typography, shape and spacing become `--fc-font-*`, `--fc-radius*` and `--fc-spacing-*`. `shape.radius` also sets `--radius`.

## Layout settings

`theme.layout` feeds the form's [layout](/docs/react/layouts). `maxWidth`, `alignment` and `progressPosition` become the layout's `maxWidth`, `align` and `progress`. A `layout` prop on `<Form>` wins over them. `sectionLayout` picks how a section is framed (`card`, `flat` or `bordered`). The page, focus, split, stepper, embed and dialog shells ignore it.

## Dark mode

The stylesheet defines one palette, the light one. Dark styles come from the `dark` class: add it to an ancestor such as `<html>`, and give the form dark colours by switching the theme:

```tsx
const theme = isDark ? darkTheme : lightTheme

<Form schema={schema} theme={theme} onSubmit={save} />
```

If you inherit from the host page instead, define your variables under `.dark` in your own CSS and the form follows.

## CSS custom properties

The theme is converted to CSS custom properties on the form's wrapper element. Use them in your own CSS:

```css
.my-form-wrapper {
  border: 1px solid var(--border);
  background: var(--card);
  font-family: var(--fc-font-family);
}
```

### How the CSS variable chain works

```
Host page :root CSS variables (--background, --primary, etc.)
    → Inherited by Form automatically
    → theme prop overrides specific values via inline styles
    → themeToCssVars() converts to --fc-* variables
    → components read these variables
    → Your custom CSS can also read them
```

## ThemeProvider

For advanced use cases, wrap your app in `FormEngineThemeProvider`:

```tsx
import { FormEngineThemeProvider } from '@squaredr/fieldcraft/react'

function App() {
  return (
    <FormEngineThemeProvider theme={myTheme}>
      {/* All Form instances inside inherit this theme */}
      <Form schema={form1} onSubmit={handle1} />
      <Form schema={form2} onSubmit={handle2} />
    </FormEngineThemeProvider>
  )
}
```

`useTheme()` reads the current theme from context:

```tsx
import { useTheme } from '@squaredr/fieldcraft/react'

function CustomComponent() {
  const theme = useTheme()
  return <div style={{ color: theme.colors?.primary }}>Themed content</div>
}
```

## Next steps

- [Custom field types](/docs/react/custom-field-types) — register your own field components
- [Form](/docs/react/form-renderer) — all Form props
