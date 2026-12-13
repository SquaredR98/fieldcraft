import {
  formatMessage,
  type Message,
  type MessageVars,
  type ValidationMessageKey,
} from "@squaredr/fieldcraft";
import type { fieldMessages } from "./field-messages";

export type { Message, MessageVars };

/** The renderer's own text (navigation, progress, status), in English. Fields' text is in `fieldMessages`. */
export const coreMessages = {
  "nav.back": "Back",
  "nav.next": "Next",
  "nav.continue": "Continue",
  "nav.submit": "Submit",
  "nav.submitting": "Submitting…",
  "nav.enterHint": "Press {key} to continue",
  "nav.enterKey": "Enter",

  "progress.label": "Progress",
  "progress.stepOf": "Step {current} of {total}",
  "progress.partOf": "Part {current} of {total}",
  "progress.sectionOf": "Section {current} of {total}",
  "progress.questionOf": "Question {current} of {total}",
  "progress.questionCount": "{current} / {total}",
  "sections.label": "Form sections",
  "split.journey": "Steps",
  "stepper.label": "Steps",
  "dialog.close": "Close",
  "review.title": "Review your answers",
  "review.open": "Review answers",
  "review.return": "Back to review",
  "review.edit": "Edit",
  "review.editSection": "Edit {section}",
  "review.empty": "Not answered",
  "stepper.skipped": "Skipped",
  "stepper.status.done": "completed",
  "stepper.status.current": "current step",
  "stepper.status.upcoming": "not started",
  "stepper.status.skipped": "skipped step",

  "status.loading": "Loading…",
  "status.loadError": "This step could not be loaded.",
  "status.retry": "Retry",
  "status.submitError": "We couldn't send your response. Please try again.",
  "status.completed": "Thank you! Your response has been submitted.",
  "status.recorded": "Your response has been recorded.",
  "status.continue": "Continue",
  "status.renderError": "Something went wrong rendering this section.",
  "status.renderErrorHelp": "Please refresh the page. If the problem persists, contact support.",
  "errors.summary": "Validation errors",
  "errors.headingOne": "Please fix 1 error before submitting",
  "errors.headingMany": "Please fix {count} errors before submitting",

  "draft.title": "Resume draft",
  "draft.found": "You have a saved draft.",
  "draft.foundAt": "You have a saved draft from {date}.",
  "draft.resume": "Resume",
  "draft.startOver": "Start over",
} satisfies Record<string, Message>;

/** Every message key: the renderer's and the fields'. */
export type MessageKey = keyof typeof coreMessages | keyof typeof fieldMessages;


/** Messages to use in place of the defaults. */
export type Messages = Record<MessageKey, Message>;

/**
 * What `messages` accepts: some keys (the renderer's, and on `<Form>` the
 * engine's validation keys too: they never collide), or a function (for a translation
 * library) that returns `undefined` to keep the default.
 */
export type MessagesInput =
  | Partial<Messages & Record<ValidationMessageKey, Message>>
  | ((key: MessageKey | ValidationMessageKey, vars?: MessageVars) => string | undefined);

export { formatMessage };

/** Looks up a key: the developer's messages, then `defaults`, then the renderer's own. */
export function translate(
  input: MessagesInput | undefined,
  key: MessageKey,
  vars?: MessageVars,
  defaults?: Partial<Record<MessageKey, Message>>,
): string {
  if (typeof input === "function") {
    const text = input(key, vars);
    if (text !== undefined) {
      return text;
    }
  } else if (input?.[key] !== undefined) {
    return formatMessage(input[key]!, vars);
  }
  const fallback = defaults?.[key] ?? (coreMessages as Partial<Record<MessageKey, Message>>)[key];
  return fallback === undefined ? key : formatMessage(fallback, vars);
}
