// What /llms.txt tells a language model writing a FieldCraft schema. Facts
// here are checked against the package sources by __tests__/lib/llms.test.ts.

export const FIELD_TYPES = [
  "short_text", "long_text", "email", "phone", "phone_international", "url", "legal_name",
  "number", "slider", "rating", "nps", "likert", "opinion_scale", "single_select",
  "multi_select", "dropdown", "boolean", "country_select", "ranking", "date", "date_range",
  "time", "appointment", "file_upload", "signature", "image_capture", "address", "payment",
  "matrix", "repeater", "calculated", "hidden", "scoring", "consent",
] as const;

export const DISPLAY_TYPES = [
  "section_header", "info_block", "page_break", "welcome-screen", "thank-you-screen",
  "rich-text", "image", "video", "divider", "spacer",
] as const;

export const NEEDS_OPTIONS = ["single_select", "multi_select", "dropdown", "ranking"] as const;

/** Load in every published 1.x core. */
export const RULES_EVERY_1X = [
  "required", "min", "max", "minLength", "maxLength", "pattern", "email", "phone", "url",
  "date", "fileSize", "fileType", "custom", "async",
] as const;

/** Typed since 1.4.0, but rejected at load before core 1.14.0. */
export const RULES_SINCE_1_14 = [
  "integer", "positiveNumber", "alphanumeric", "noSpecialChars", "minItems", "maxItems",
  "compareToField",
] as const;

export const OPERATORS = [
  "eq", "neq", "gt", "gte", "lt", "lte", "in", "notIn", "exists", "notExists", "isEmpty",
  "isNotEmpty", "contains", "notContains", "startsWith", "endsWith", "between", "matches",
  "matchesRegex", "dateAfter", "dateBefore", "arrayContains", "arrayNotContains",
  "lengthGreaterThan", "lengthLessThan",
] as const;

const SITE = "https://fieldcraft.squaredr.tech";
const list = (items: readonly string[]) => items.map((i) => `\`${i}\``).join(", ");

export function llmsText(): string {
  return `# FieldCraft

> Forms from a JSON schema. An engine (\`@squaredr/fieldcraft-core\`) holds the logic: conditions, validation, calculations, navigation. A React renderer (\`@squaredr/fieldcraft-react\`) draws it. Responses go to the developer's own endpoint; FieldCraft has no server in the middle.

This file is for language models writing FieldCraft schemas. Follow it exactly: a schema that breaks these rules is rejected when the engine is created.

## Check your output

\`\`\`ts
import { validateSchema } from "@squaredr/fieldcraft-core";
validateSchema(schema); // throws FormEngineSchemaError listing every problem
\`\`\`

## A minimal valid schema

\`\`\`json
{
  "id": "contact",
  "version": "1.0.0",
  "title": "Contact us",
  "submitAction": { "type": "callback" },
  "settings": { "displayMode": "stepped" },
  "sections": [
    {
      "id": "about",
      "title": "About you",
      "questions": [
        { "id": "name", "type": "short_text", "label": "Full name", "required": true },
        { "id": "email", "type": "email", "label": "Email", "validation": [{ "type": "email" }] }
      ]
    }
  ]
}
\`\`\`

## Rules

- Top level needs \`id\`, \`version\`, \`title\`, \`submitAction\` and a \`sections\` array. Questions live inside sections, never at the top level.
- \`submitAction.type\` is \`"callback"\`, \`"http"\` or \`"adapter"\`.
- \`settings.displayMode\` is \`"classic"\` (all at once), \`"stepped"\` (a section per step) or \`"conversational"\` (a question per step).
- Every section and question \`id\` is unique across the form.
- ${list(NEEDS_OPTIONS)} need an \`options\` array of \`{ "value", "label" }\`.
- A \`config\` object, when present, must have \`config.type\` equal to the question's \`type\`.
- Display types never take \`required\` or \`validation\`: ${list(DISPLAY_TYPES)}.
- \`showIf\` is \`{ "field", "operator", "value" }\` or \`{ "combine": "AND" | "OR", "conditions": [...] }\`, on a question or a section. \`field\` must be a question \`id\` in the form.

## Field types

Input (${FIELD_TYPES.length}): ${list(FIELD_TYPES)}.

Display (${DISPLAY_TYPES.length}): ${list(DISPLAY_TYPES)}.

## Validation rules

These ${RULES_EVERY_1X.length} load in every 1.x version: ${list(RULES_EVERY_1X)}.

These ${RULES_SINCE_1_14.length} need \`@squaredr/fieldcraft-core\` 1.14.0 or later; older versions reject the schema: ${list(RULES_SINCE_1_14)}. \`compareToField\` takes \`fieldId\` (a question id) and \`operator\` (\`eq\`, \`neq\`, \`gt\`, \`gte\`, \`lt\`, \`lte\`).

\`applyIf\` (a condition) and \`severity\` (\`"error"\`, \`"warning"\`, \`"info"\`) on a rule also need 1.14.0 or later; older versions ignore them. If the version is unknown, leave them out.

## Condition operators (${OPERATORS.length})

${list(OPERATORS)}.

## More

- Docs: ${SITE}/docs
- Schema reference: ${SITE}/docs/core-concepts/schema-anatomy
- Validation: ${SITE}/docs/core-concepts/validation
- Conditional logic: ${SITE}/docs/core-concepts/conditional-logic
`;
}
