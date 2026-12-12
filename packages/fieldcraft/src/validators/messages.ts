export type MessageVars = Record<string, string | number>;

/** Text with `{name}` placeholders, or a function of the same values. */
export type Message = string | ((vars: MessageVars) => string);

/** A message's text, its placeholders filled; unknown placeholders stay as written. */
export function formatMessage(message: Message, vars: MessageVars = {}): string {
  if (typeof message === "function") {
    return message(vars);
  }
  return message.replace(/\{(\w+)\}/g, (whole, name: string) =>
    name in vars ? String(vars[name]) : whole,
  );
}

/** The engine's validation messages, in English. A rule's own `message` wins over these. */
export const defaultValidationMessages = {
  required: "This field is required",
  min: "Must be at least {min}",
  max: "Must be at most {max}",
  minLength: "Must be at least {min} characters",
  maxLength: "Must be at most {max} characters",
  pattern: "Invalid format",
  email: "Please enter a valid email address",
  phone: "Please enter a valid phone number",
  url: "Please enter a valid URL",
  date: "Please enter a valid date",
  dateAfter: "Date must be after {min}",
  dateBefore: "Date must be before {max}",
  fileSize: "File must be smaller than {max}MB",
  fileType: "File type must be one of: {types}",
  integer: "Must be a whole number",
  positiveNumber: "Must be a positive number",
  alphanumeric: "Must contain only letters and numbers",
  noSpecialChars: "Must not contain special characters",
  minItems: "Must have at least {min} item(s)",
  maxItems: "Must have at most {max} item(s)",
  // {operator}: the English phrase ("greater than"); {op}: the code (gt); {field}: the other id.
  compareToField: "Must be {operator} the value of {field}",
  matrixAll: "All rows must be answered ({remaining} remaining)",
  matrixAny: "At least one row must be answered",
  minSelections: ({ min }: MessageVars) =>
    `Select at least ${min} option${Number(min) === 1 ? "" : "s"}`,
} satisfies Record<string, Message>;

export type ValidationMessageKey = keyof typeof defaultValidationMessages;

/**
 * What the engine's `messages` option accepts: some keys, or a function (for
 * a translation library) that returns `undefined` to keep the default.
 */
export type ValidationMessagesInput =
  | Partial<Record<ValidationMessageKey, Message>>
  | ((key: ValidationMessageKey, vars?: MessageVars) => string | undefined);

/** The text for a validation message key: the developer's first, then English. */
export function validationMessage(
  input: ValidationMessagesInput | undefined,
  key: ValidationMessageKey,
  vars?: MessageVars,
): string {
  if (typeof input === "function") {
    const text = input(key, vars);
    if (text !== undefined) {
      return text;
    }
  } else if (input?.[key] !== undefined) {
    return formatMessage(input[key]!, vars);
  }
  return formatMessage(defaultValidationMessages[key], vars);
}
