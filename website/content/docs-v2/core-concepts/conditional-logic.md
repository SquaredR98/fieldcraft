---
title: Conditional logic
description: Show or hide questions and sections based on earlier answers using condition expressions, compound logic, and jump rules.
---

## Condition expressions

A `ConditionExpression` is the building block for all conditional logic in FieldCraft. It can be a simple comparison or a compound expression combining multiple conditions.

### Simple condition

```ts
type ConditionExpression = {
  field: string              // Field ID to check
  operator: ConditionOperator
  value: unknown             // Value to compare against
}
```

```ts
// Show this field only when "role" equals "developer"
showIf: { field: 'role', operator: 'eq', value: 'developer' }
```

### Compound condition

```ts
type ConditionExpression = {
  combine: 'AND' | 'OR'                // Upper case; defaults to 'AND'
  conditions: ConditionExpression[]    // Recursive — can nest arbitrarily
}
```

```ts
// Show when role is developer AND experience is 5+ years
showIf: {
  combine: 'AND',
  conditions: [
    { field: 'role', operator: 'eq', value: 'developer' },
    { field: 'years_experience', operator: 'gte', value: 5 },
  ],
}
```

Compound conditions nest arbitrarily — you can put `AND` inside `OR` inside `AND`. Lower-case `'and'` / `'or'` fail the schema check.

## Operators

25 operators. `value` is what the answer is compared with; the operators marked "no value" ignore it.

| Operator | True when the answer… | Example |
|----------|-----------------------|---------|
| `eq` | equals `value` (strict, so `'5'` is not `5`) | `{ field: 'status', operator: 'eq', value: 'active' }` |
| `neq` | does not equal `value` | `{ field: 'status', operator: 'neq', value: 'inactive' }` |
| `gt` | is greater than `value`, as numbers | `{ field: 'age', operator: 'gt', value: 18 }` |
| `gte` | is greater than or equal to `value` | `{ field: 'score', operator: 'gte', value: 80 }` |
| `lt` | is less than `value` | `{ field: 'quantity', operator: 'lt', value: 100 }` |
| `lte` | is less than or equal to `value` | `{ field: 'rating', operator: 'lte', value: 3 }` |
| `between` | is within `[min, max]`, both included | `{ field: 'age', operator: 'between', value: [18, 65] }` |
| `in` | is one of the values in the array | `{ field: 'country', operator: 'in', value: ['US', 'CA', 'UK'] }` |
| `notIn` | is none of them | `{ field: 'plan', operator: 'notIn', value: ['free', 'trial'] }` |
| `exists` / `isNotEmpty` | is given (not empty, `null` or `''`); no value | `{ field: 'email', operator: 'exists' }` |
| `notExists` / `isEmpty` | is not given; no value | `{ field: 'phone', operator: 'isEmpty' }` |
| `contains` | as text, contains `value` | `{ field: 'notes', operator: 'contains', value: 'urgent' }` |
| `notContains` | as text, does not contain `value` | `{ field: 'name', operator: 'notContains', value: 'test' }` |
| `startsWith` | as text, starts with `value` | `{ field: 'code', operator: 'startsWith', value: 'PRO-' }` |
| `endsWith` | as text, ends with `value` | `{ field: 'email', operator: 'endsWith', value: '@company.com' }` |
| `matches` / `matchesRegex` | as text, matches the regular expression | `{ field: 'id', operator: 'matches', value: '^[A-Z]{3}-\\d{4}$' }` |
| `dateAfter` | is a date after `value` (ISO string or timestamp) | `{ field: 'start', operator: 'dateAfter', value: '2026-01-01' }` |
| `dateBefore` | is a date before `value` | `{ field: 'dob', operator: 'dateBefore', value: '2008-01-01' }` |
| `arrayContains` | is a list (multi-select, checkboxes) holding `value` | `{ field: 'topics', operator: 'arrayContains', value: 'billing' }` |
| `arrayNotContains` | is a list not holding `value`, or not a list | `{ field: 'topics', operator: 'arrayNotContains', value: 'spam' }` |
| `lengthGreaterThan` | has more than `value` characters or items | `{ field: 'bio', operator: 'lengthGreaterThan', value: 50 }` |
| `lengthLessThan` | has fewer than `value` characters or items | `{ field: 'tags', operator: 'lengthLessThan', value: 4 }` |

For a multi-select answer, use `arrayContains`, not `contains`: `contains` compares text. An empty list counts as given for `exists`; to test "nothing picked", use `{ operator: 'lengthLessThan', value: 1 }`. A regular expression that does not compile makes `matches` false, as does one with a nested repeat (see [Regex pattern](/docs/core-concepts/validation#regex-pattern)) or an answer over 10,000 characters.

## Where conditions are used

### Field visibility — `showIf`

```ts
{
  id: 'medication_details',
  type: 'long_text',
  label: 'List your current medications',
  showIf: { field: 'takes_medication', operator: 'eq', value: true },
}
```

When `showIf` evaluates to `false`:
- The field is hidden from the UI
- Its value is excluded from validation
- Its value is excluded from the submission response

If the user fills in the field, then changes an earlier answer so the field becomes hidden, the value is still in memory but won't be submitted.

### Conditional required

```ts
{
  id: 'phone',
  type: 'phone',
  label: 'Phone number',
  required: { field: 'contact_method', operator: 'eq', value: 'phone' },
}
```

The field is only required when the condition is `true`. If `required` is `false` or the condition evaluates to `false`, the field is optional.

### Conditional disabled

```ts
{
  id: 'custom_amount',
  type: 'number',
  label: 'Custom amount',
  disabled: { field: 'plan', operator: 'eq', value: 'fixed' },
}
```

### Section visibility

```ts
{
  id: 'developer_questions',
  title: 'Developer Experience',
  showIf: { field: 'role', operator: 'eq', value: 'developer' },
  questions: [/* ... */],
}
```

When a section's `showIf` is `false`, the section is removed from navigation entirely. If the user was currently on that section, the engine moves them to the first visible section.

### Jump rules

```ts
{
  id: 'triage',
  title: 'Triage',
  questions: [/* ... */],
  onExit: {
    rules: [
      {
        condition: { field: 'severity', operator: 'eq', value: 'critical' },
        jumpTo: 'escalation',
      },
      {
        condition: { field: 'severity', operator: 'eq', value: 'low' },
        jumpTo: 'self_service',
      },
    ],
    default: 'general_support',
  },
}
```

Jump rules are evaluated in order when the user leaves a section. The first matching rule wins. A rule whose target section is hidden is skipped, as is a hidden `default`; with nothing left, the form goes to the next visible section. The schema check rejects a `jumpTo` or `default` that names no section.

## Evaluation behaviour

Conditions are re-evaluated on every value change. When the user types into a field, the engine:

1. Updates `state.values`
2. Re-evaluates all `showIf` conditions
3. Re-evaluates all conditional `required` and `disabled` properties
4. Recalculates visible sections and navigation state
5. Notifies subscribers (React re-renders)

This cascade happens synchronously and is fast — the condition evaluator is a pure function with no side effects.

### A hidden answer counts as unanswered

Conditions, `required` / `disabled` / `readonly` rules, jump rules, validation, calculations and scores read only the answers the respondent can see. Say "Which model?" shows when "Do you have a car?" is "yes", and "Insurer" shows when a model is given:

- The respondent answers yes, gives a model and an insurer, then changes to "no".
- "Which model?" hides, so its answer counts as unanswered, so "Insurer" hides too.
- A total that added the car's cost no longer does.

Nothing is deleted. If they change back to "yes", both questions return with their answers, and the total includes the cost again. `state.values` keeps everything entered; `state.activeValues` holds the visible answers. Only the visible answers on the final path are submitted (see [Schema anatomy](/docs/core-concepts/schema-anatomy#only-the-final-path-is-sent)).

Conditions that hide each other in a loop (A shows when B is empty, B shows when A is empty) do not hang the form: the engine stops after a bounded number of rounds. Avoid writing them.

## Next steps

- [Validation](/docs/core-concepts/validation) — validate field values with 21 rule types
- [Computed fields](/docs/core-concepts/computed-fields) — derive values from expressions
- [Multi-step forms](/docs/core-concepts/multi-step-forms) — navigation, progress, and jump rules

## Related reading

- [Build a Multi-Step Survey in 5 Minutes](/blog/build-multi-step-survey) — practical tutorial using `showIf` conditions
- [6 Hard-Won UX Lessons](/blog/form-ux-lessons) — why conditional fields should hide, not disable
