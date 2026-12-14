# FieldCraft

A headless, pure TypeScript form engine with a React renderer. Define forms as JSON schemas, render them with 44 pre-built field components (34 input types plus 10 layout blocks), and get multi-step flows, conditional visibility, validation, and computed fields out of the box.

I built this to learn how to publish and maintain npm packages. It works and I use it, but it's a spare-time project — releases are irregular and there are [known gaps](https://fieldcraft.squaredr.tech/#gaps). MIT, so it's yours if it's useful.

[![MIT License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.5-blue)]()
[![React](https://img.shields.io/badge/React-18%20%7C%2019-blue)]()
[![npm version](https://img.shields.io/npm/v/@squaredr/fieldcraft-core)](https://www.npmjs.com/package/@squaredr/fieldcraft-core)


## Packages

| Package | Description | Version |
|---------|-------------|---------|
| [`@squaredr/fieldcraft-core`](packages/core) | Headless TypeScript engine — schema, validation, conditional visibility, state management | [![npm](https://img.shields.io/npm/v/@squaredr/fieldcraft-core)](https://www.npmjs.com/package/@squaredr/fieldcraft-core) |
| [`@squaredr/fieldcraft-react`](packages/react-old) | React renderer — 44 field components (34 input + 10 structural), hooks, theming, pluggable field registry | [![npm](https://img.shields.io/npm/v/@squaredr/fieldcraft-react)](https://www.npmjs.com/package/@squaredr/fieldcraft-react) |
| [`@squaredr/fieldcraft-adapters`](packages/adapters) | Submission adapters — HTTP, Postgres, Supabase, Webhook | [![npm](https://img.shields.io/npm/v/@squaredr/fieldcraft-adapters)](https://www.npmjs.com/package/@squaredr/fieldcraft-adapters) |
| [`@squaredr/fieldcraft-templates`](packages/templates) | 16 free form templates — general, HR, and more | [![npm](https://img.shields.io/npm/v/@squaredr/fieldcraft-templates)](https://www.npmjs.com/package/@squaredr/fieldcraft-templates) |

**2.0 is in development** as one package, [`@squaredr/fieldcraft`](packages/fieldcraft), with the React renderer at `@squaredr/fieldcraft/react`. It is not published yet; install the packages above until it is.

**1.x is in maintenance.** One final 1.x release (core 1.14.0, react 1.15.0) ships alongside 2.0, with the last fixes and a guide to moving across. After that, 1.x gets no further releases.

## Install

```bash
npm install @squaredr/fieldcraft-core @squaredr/fieldcraft-react
```

## Quick Start

```tsx
import { FormEngineRenderer } from "@squaredr/fieldcraft-react";
import "@squaredr/fieldcraft-react/styles.css";

const schema = {
  id: "contact",
  version: "1.0.0",
  title: "Contact Us",
  submitAction: { type: "callback" },
  sections: [
    {
      id: "main",
      title: "Contact Info",
      questions: [
        { id: "name", type: "short_text", label: "Full Name", required: true },
        { id: "email", type: "email", label: "Email", required: true },
        {
          id: "subject",
          type: "dropdown",
          label: "Subject",
          options: [
            { value: "general", label: "General Inquiry" },
            { value: "support", label: "Support" },
            { value: "feedback", label: "Feedback" },
          ],
        },
        { id: "message", type: "long_text", label: "Message" },
      ],
    },
  ],
};

function App() {
  return (
    <FormEngineRenderer
      schema={schema}
      onSubmit={async (response) => {
        console.log(response);
      }}
    />
  );
}
```

## Features

- **Headless core** -- pure TypeScript engine with zero UI dependencies; bring your own renderer or use the React package
- **34 input field types** -- ratings, NPS, matrix grids, file uploads, signatures, address blocks, and all the standard inputs -- plus 10 structural types that render but never hold a value
- **JSON schemas** -- define entire forms as plain objects in TypeScript or JSON
- **Display modes** -- stepped (wizard), classic (all-at-once), or conversational (one question at a time, Typeform-style)
- **Multi-step flows** -- wizard-style sections with progress tracking and back/next navigation
- **Conditional visibility** -- show/hide fields based on answers, with AND/OR combinators
- **Validation** -- required, regex, min/max, custom sync/async validators
- **Computed fields** -- derive values automatically from other responses, with aggregate functions (SUM, AVG, COUNT, MIN, MAX) for repeater fields
- **Draft persistence** -- save and resume in-progress forms
- **Theme system** -- CSS custom properties with auto-inherit from host page; drive it from your own design tokens
- **Pluggable fields** -- swap any field component via the field registry
- **Type-safe** -- full TypeScript types for schemas, configs, and responses

## Field Types

| Category | Types |
|----------|-------|
| Text | `short_text` `long_text` `email` `phone` `phone_international` `url` `legal_name` |
| Numeric | `number` `slider` `rating` `nps` `likert` `opinion_scale` |
| Selection | `single_select` `multi_select` `dropdown` `boolean` `country_select` `ranking` |
| Date/Time | `date` `date_range` `time` `appointment` |
| Media | `file_upload` `signature` `image_capture` |
| Advanced | `address` `payment` `matrix` `repeater` `calculated` `hidden` `scoring` |
| Structural | `consent` `info_block` `section_header` `page_break` |
| Content | `welcome-screen` `thank-you-screen` `rich-text` `image` `video` `divider` `spacer` |

## Adapters

Persist form submissions, drafts, and schemas to any backend. All adapters ship in a single package with subpath imports:

```bash
npm install @squaredr/fieldcraft-adapters
```

```typescript
import { createPostgresAdapter } from '@squaredr/fieldcraft-adapters/postgres'
import { createSupabaseAdapter } from '@squaredr/fieldcraft-adapters/supabase'
import { createWebhookAdapter } from '@squaredr/fieldcraft-adapters/webhook'
```

| Adapter | Highlights |
|---------|-----------|
| **HTTP** | Built into core — POST to any endpoint with timeouts and custom headers |
| **Postgres** | Drizzle ORM, AES-256-GCM encryption, draft persistence |
| **Supabase** | Field-level encryption, RLS, schema CRUD |
| **Webhook** | HMAC-SHA256 signing, exponential backoff retries |

## Templates

16 production-ready form schemas included in [`@squaredr/fieldcraft-templates`](packages/templates):

```bash
npm install @squaredr/fieldcraft-templates
```

Contact form, feedback survey, NPS, job application, event registration, bug report, employee onboarding, leave request, and more.

## Project Structure

```
fieldcraft/
├── packages/
│   ├── core/                  # 1.x form engine (pure TypeScript)
│   ├── react-old/             # 1.x React renderer + 44 field components
│   ├── fieldcraft/            # 2.0: @squaredr/fieldcraft (engine, /lean, /react)
│   ├── react/                 # 2.0: source of @squaredr/fieldcraft/react
│   ├── adapters/              # Submission adapters (HTTP, Postgres, Supabase, Webhook)
│   └── templates/             # 16 free form schemas
├── website/                   # Docs site (fieldcraft.squaredr.tech)
└── tooling/                   # Shared configs (TypeScript, Tailwind, ESLint)
```

## Community

- **Docs** — [fieldcraft.squaredr.tech/docs](https://fieldcraft.squaredr.tech/docs)
- **Bugs and feature requests** — [Open an issue](https://github.com/SquaredR98/fieldcraft/issues). A schema that reproduces the problem is the most useful thing you can attach.

## Development

```bash
# Prerequisites: Node.js 18+, pnpm 9+

# Install
pnpm install

# Build all packages
pnpm build

# Run tests (824 core + 288 react + 56 adapters + 102 templates = 1,270 passing)
pnpm test

# Start docs site
pnpm --filter @squaredr/fieldcraft-website dev
```

## Contributing

Contributions are welcome. This is a spare-time project, so reviews can be slow — please open an issue first to agree on the approach before writing code. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE)
