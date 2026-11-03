---
title: Licence & activation
description: FieldCraft Pro licensing, activation, and what's included.
---

## What's included

FieldCraft Pro is a single commercial package (`@squaredr/fieldcraft-pro`):

| Component | Description |
|-----------|-------------|
| **FormBuilder** | Drag-and-drop form designer with JSON editor, live preview, logic map, and template gallery. |
| **ResponseViewer** | Response browser with table, card, detail and timeline views, plus search, filter, export and statistics. |

Both auto-inherit your host page's CSS custom properties, so no theme configuration is required for basic usage.

Theming itself is open source — the theme format, the presets and the CSS
bridge are all free. See [Theming](/docs/react/theming), and the [theme
editor note](/docs/pro/theme-editor) for where the visual editor is going.

## Licence

**Not yet on sale.** Pricing is planned at a one-time **$199** per
production domain — one licence key per production domain, unlimited
development and localhost use, twelve months of updates — but the purchase
flow is not open, so nothing on this page can be bought today. See
[Pro](/pro) for current status.

## Installation

```bash
pnpm add @squaredr/fieldcraft-pro
```

## Activation

Set your licence key as an environment variable:

```bash title=".env.local"
FIELDCRAFT_PRO_KEY=your-licence-key-here
```

Pro components check the licence key at runtime. Without a valid key, Pro components render in demo mode with a watermark.

## Self-hosted

FieldCraft Pro is fully self-hosted. Your data never leaves your infrastructure:

- All components run entirely in the browser
- Schemas are stored wherever you choose (database, file system, CMS)
- No telemetry or phone-home calls
- No dependency on SquaredR servers

## Open source + Pro

The open-source packages (`core`, `react`, `adapters`, `templates`) are MIT-licensed and free forever. Pro is a commercial add-on — you don't need it to use FieldCraft.

| | Open source | Pro |
|---|---|---|
| Form rendering | Included | Included |
| 34 input field types | Included | Included |
| Validation, conditions, computed fields | Included | Included |
| Theming, hooks, adapters | Included | Included |
| Visual form builder | — | Included |
| Theme editor | — | Included |
| Response viewer | — | Included |

## Next steps

- [Visual builder](/docs/pro/visual-builder) — drag-and-drop form designer
- [Theme editor](/docs/pro/theme-editor) — visual theme customizer
- [Response viewer](/docs/pro/response-viewer) — browse and export form responses
- [Templates](/docs/pro/templates) — pre-built form schemas
