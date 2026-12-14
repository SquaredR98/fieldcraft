---
title: Your first form
description: Build a stepped contact form with validation, a conditional field and submission, from install to a working form.
---

## What you'll build

A contact form with three steps:

1. **Contact details**: name, email, and a phone number that appears only when the respondent prefers a call.
2. **Your message**: subject, message body, an urgent toggle.
3. **Confirm**: a consent checkbox, then a review of every answer, then submit.

Along the way you use field types, validation, a conditional `required`, `showIf`, the review step and a submit callback.

## Step 1: Install

```sh
npm i @squaredr/fieldcraft react react-dom radix-ui dompurify
```

`react`, `react-dom`, `radix-ui` and `dompurify` are peer packages of the renderer. See [Installation](/docs/getting-started/installation) for the engine-only install.

## Step 2: Create the schema

A form is a schema: an object with an `id`, a `version`, `sections` of questions, and a `submitAction`. Start with an empty one:

```ts title="schemas/contact-form.ts"
import type { FormEngineSchema } from '@squaredr/fieldcraft/react'

export const contactFormSchema = {
  id: 'contact-form',
  version: '1.0.0',
  title: 'Contact Us',
  description: 'We usually respond within 24 hours.',
  settings: {
    displayMode: 'stepped',
    showProgress: true,
    review: true,
  },
  sections: [
    /* steps 3 and 4 add the sections here */
  ],
  submitAction: { type: 'callback' },
  onComplete: {
    type: 'message',
    message: "Thank you! We'll be in touch shortly.",
  },
} satisfies FormEngineSchema
```

- `id` and `version` go into every submitted response, so your backend knows which form and version produced it.
- `displayMode: 'stepped'` shows one section at a time with Back and Next.
- `review: true` adds a step before Submit that lists every answer, grouped by section, each with an Edit link. See [the review step](/docs/react/layouts#the-review-step).
- `submitAction: { type: 'callback' }` means you handle the response in `onSubmit` (step 6).

## Step 3: Add the first section

Put this in the `sections` array:

```ts
{
  id: 'contact',
  title: 'Contact Details',
  questions: [
    {
      id: 'full_name',
      type: 'short_text',
      label: 'Full name',
      required: true,
      placeholder: 'Jane Smith',
      validation: [
        { type: 'minLength', value: 2, message: 'Please enter your full name.' },
      ],
    },
    {
      id: 'email',
      type: 'email',
      label: 'Email address',
      required: true,
      helpText: "We'll send a confirmation to this address.",
    },
    {
      id: 'preferred_contact',
      type: 'single_select',
      label: 'Preferred contact method',
      required: true,
      options: [
        { label: 'Email', value: 'email' },
        { label: 'Phone', value: 'phone' },
      ],
    },
    {
      id: 'phone',
      type: 'phone',
      label: 'Phone number',
      // Required only when the respondent prefers a call
      required: { field: 'preferred_contact', operator: 'eq', value: 'phone' },
      // Shown only when the respondent prefers a call
      showIf: { field: 'preferred_contact', operator: 'eq', value: 'phone' },
    },
  ],
},
```

- **`validation`** is a list of rules. Each can carry its own `message`. The rule types are listed in [Validation](/docs/core-concepts/validation).
- **Conditional `required`**: instead of `true`, pass a condition. The phone field is required only when "Phone" is chosen.
- **`showIf`**: the phone field is hidden until "Phone" is chosen. A hidden field is not validated and is left out of the response.

More on both in [Conditional logic](/docs/core-concepts/conditional-logic).

## Step 4: Add the message and confirm sections

Add two more sections after the first:

```ts
{
  id: 'message',
  title: 'Your Message',
  questions: [
    {
      id: 'subject',
      type: 'dropdown',
      label: 'Subject',
      required: true,
      options: [
        { label: 'General enquiry', value: 'general' },
        { label: 'Technical support', value: 'support' },
        { label: 'Billing', value: 'billing' },
        { label: 'Partnership', value: 'partnership' },
      ],
      config: { type: 'dropdown', searchable: false },
    },
    {
      id: 'message',
      type: 'long_text',
      label: 'Message',
      required: true,
      placeholder: 'Describe what you need help with...',
      config: { type: 'long_text', rows: 5, maxLength: 2000, showCharCount: true },
    },
    {
      id: 'priority',
      type: 'boolean',
      label: 'This is urgent',
      config: { type: 'boolean', style: 'toggle', trueLabel: 'Yes', falseLabel: 'No' },
    },
  ],
},
{
  id: 'confirm',
  title: 'Confirm',
  questions: [
    {
      id: 'consent',
      type: 'consent',
      label: 'Data processing consent',
      required: true,
      config: {
        type: 'consent',
        text: 'I agree to the processing of my personal data in accordance with the privacy policy.',
        checkboxLabel: 'I agree',
      },
    },
  ],
},
```

`config` holds the settings that belong to one field type. A `long_text` takes `rows`, `maxLength` and `showCharCount`; a `boolean` can draw as a toggle, radio or checkbox. See [Field types](/docs/core-concepts/field-types) for each type's config.

Only input types take `required` and `validation`. The 10 display-only types (`info_block`, `divider`, `page_break` and so on) never do; the schema validator rejects them.

## Step 5: Render it

```tsx title="app/contact/page.tsx"
'use client'

import { Form } from '@squaredr/fieldcraft/react'
import '@squaredr/fieldcraft/react/styles.css'
import { contactFormSchema } from '@/schemas/contact-form'

export default function ContactPage() {
  return (
    <div style={{ maxWidth: 640, margin: '0 auto', padding: '2rem' }}>
      <Form
        schema={contactFormSchema}
        onSubmit={async (response) => {
          await fetch('/api/contact', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(response),
          })
        }}
      />
    </div>
  )
}
```

`/react` is client-only, hence `'use client'` in a framework with server components. The stylesheet import is required.

`onSubmit` receives a `FormResponse`, not bare values: `schemaId`, `schemaVersion`, `values`, `submittedAt`, `sessionToken`, and `completionTimeMs` when it is known. It runs only after every visible field passes validation. See [Form renderer](/docs/react/form-renderer) for what happens when submission fails.

## Step 6: Try it

Run the app and walk the form:

- Press Next with the name empty: the field shows its error and the step does not change.
- Choose "Email" as the contact method: no phone field. Choose "Phone": it appears and becomes required.
- On the last step the button reads "Review answers" and opens the review. Edit jumps back to that section.
- Fill in half the form and reload the page. The form offers **Resume** or **Start over**. Drafts need no setup in a browser; see [Drafts and prefill](/docs/submission/drafts-and-prefill).

## Step 7: Theme it

Pass a `theme` to change colours, type and shape:

```tsx
import { Form, type FormEngineTheme } from '@squaredr/fieldcraft/react'

const myTheme: FormEngineTheme = {
  colors: {
    primary: '#1F6B6E',
    background: '#F4F7F8',
    text: '#12222A',
    border: '#DCE4E8',
  },
}

<Form schema={contactFormSchema} theme={myTheme} onSubmit={handleSubmit} />
```

See [Theming](/docs/react/theming) for every token. The frame around the form (cards, stepper, side panel) is the `layout` prop; see [Layouts](/docs/react/layouts).

## Next steps

- [Schema anatomy](/docs/core-concepts/schema-anatomy): every property of the schema
- [Field types](/docs/core-concepts/field-types): all input field types and their configs
- [Conditional logic](/docs/core-concepts/conditional-logic): `showIf`, jump rules and conditional `required`
- [Layouts](/docs/react/layouts): presets, the review step and the stepper
- [Drafts and prefill](/docs/submission/drafts-and-prefill): resume, session tokens and prefill
